import {
  SEED_CERTS,
  SEED_REQUESTS,
  SEED_TIMELINES,
  SEED_REQUEST_TIMELINES,
  SEED_AGENCY_ISSUANCE,
  SEED_ATTESTATIONS,
  SEED_AUDIT_LOG,
  SEED_INTEGRATIONS,
  SEED_MONTHLY_ISSUANCE,
  SEED_POLICIES,
  SEED_SCHEDULED_REPORTS,
  SEED_SLA_STEPS,
  SEED_TENANTS,
  CAA_RESTRICTED_DOMAINS,
  agencyByCode,
} from './seed'
import type {
  AgencyCode,
  AttestationPack,
  AuditKind,
  AuditLogEntry,
  CertRequest,
  CertType,
  Certificate,
  Integration,
  PipelineStep,
  PolicyEvaluation,
  PolicySet,
  ReportSummary,
  RequestStatus,
  RetryState,
  ScheduledReport,
  ServerType,
  Tenant,
  TimelineEvent,
  TimelineKind,
} from '../types'
import { useAutopilotStore } from '../store/autopilot'

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

let certs: Certificate[] = [...SEED_CERTS]
let requests: CertRequest[] = [...SEED_REQUESTS]
let tenants: Tenant[] = [...SEED_TENANTS]
let policies: PolicySet[] = [...SEED_POLICIES]
let integrations: Integration[] = SEED_INTEGRATIONS.map((i) => ({
  ...i,
  config: i.config.map((c) => ({ ...c })),
  recent: i.recent.map((r) => ({ ...r })),
}))
let attestations: AttestationPack[] = SEED_ATTESTATIONS.map((a) => ({ ...a }))
let scheduledReports: ScheduledReport[] = SEED_SCHEDULED_REPORTS.map((r) => ({
  ...r,
  recipients: [...r.recipients],
}))

type TimelineMap = Map<string, PipelineStep[]>
const timelines: TimelineMap = new Map(
  Object.entries(SEED_REQUEST_TIMELINES),
)

// Slack toast only fires once the Slack integration has been connected in this session.
let _slackConnected = false
export function isSlackConnected() { return _slackConnected }

type Subscriber = (steps: PipelineStep[]) => void
const subscribers = new Map<string, Set<Subscriber>>()

function notify(requestId: string) {
  const steps = timelines.get(requestId)
  if (!steps) return
  subscribers.get(requestId)?.forEach((fn) => fn([...steps]))
}

export function subscribeTimeline(requestId: string, fn: Subscriber) {
  if (!subscribers.has(requestId)) subscribers.set(requestId, new Set())
  subscribers.get(requestId)!.add(fn)
  const current = timelines.get(requestId)
  if (current) fn([...current])
  return () => {
    subscribers.get(requestId)?.delete(fn)
  }
}

export function getRequestTimeline(requestId: string): PipelineStep[] {
  return timelines.get(requestId) ?? []
}

let breakGlassEnabled = true
let breakGlassReason: string | null = null

export function getAutomationState() {
  return { enabled: breakGlassEnabled, reason: breakGlassReason }
}

export function setAutomationEnabled(enabled: boolean, reason?: string) {
  breakGlassEnabled = enabled
  breakGlassReason = enabled ? null : reason ?? 'Paused by ITS admin'
}

function buildPendingPipeline(
  createdAt: string,
  opts: {
    certType?: 'Internal' | 'External'
    ca?: string
    serverType?: string
    autoRenewal?: boolean
  } = {},
): PipelineStep[] {
  const ca = opts.ca ?? 'GlobalSign'
  const serverType = opts.serverType ?? 'IIS'
  const installActor =
    serverType === 'IIS'
      ? 'InstallToServer · WinRM + certlm'
      : serverType === 'Nginx' || serverType === 'Apache'
        ? 'InstallToServer · Ansible'
        : serverType === 'F5'
          ? 'InstallToServer · F5 iControl REST'
          : 'InstallToServer Lambda'
  const bindActor =
    serverType === 'IIS'
      ? 'BindSite · New-IISBinding'
      : serverType === 'Nginx' || serverType === 'Apache'
        ? 'BindSite · reload config'
        : 'BindSite Lambda'

  const base: Omit<PipelineStep, 'status' | 'at'>[] = []
  if (opts.autoRenewal) {
    base.push({
      kind: 'AUTO_RENEWAL_TRIGGERED',
      label: 'Auto-renewal triggered',
      actor: 'CertFlow Scheduler Lambda',
    })
  }
  base.push(
    { kind: 'REQUEST_SUBMITTED', label: 'Request received', actor: 'CertFlow API' },
    { kind: 'POLICY_CHECK', label: 'Policy & allowlist check', actor: 'CheckPolicy Lambda' },
    { kind: 'CAA_PRECHECK', label: 'CAA pre-check', actor: 'CaaPreflight Lambda · dig CAA' },
    { kind: 'CSR_GENERATED', label: 'CSR + RSA-2048 keypair generated', actor: 'GenerateCSR Lambda' },
    { kind: 'CA_SUBMITTED', label: 'CSR posted to CA', actor: `SubmitToCA → ${ca}` },
    { kind: 'CA_VALIDATING', label: 'Domain validation (pre-validated *.ms.gov)', actor: ca },
    { kind: 'CA_ISSUED', label: 'Signed certificate retrieved', actor: 'RetrieveCert Lambda' },
    { kind: 'PFX_BUNDLED', label: 'PFX bundled, one-time password sealed', actor: 'BundlePFX Lambda' },
    { kind: 'INSTALLED', label: 'Installed on target server', actor: installActor },
    { kind: 'BINDING_UPDATED', label: 'Site binding updated', actor: bindActor },
    { kind: 'VERIFIED_LIVE', label: 'Verified live TLS handshake', actor: 'VerifyTLS Lambda · openssl s_client' },
  )
  if (opts.certType === 'External') {
    base.push({
      kind: 'FORTIMANAGER_SYNCED',
      label: 'FortiManager synced',
      actor: 'FortiManager Lambda · REST API',
    })
  }
  base.push({
    kind: 'DELIVERED',
    label: 'Agency notified · cert live and serving',
    actor: 'DeliverToAgency Lambda',
  })
  return base.map((s, i) => ({
    ...s,
    status: i === 0 ? 'done' : 'pending',
    at: i === 0 ? createdAt : null,
  }))
}

const STEP_DURATIONS_MS: Record<string, number> = {
  AUTO_RENEWAL_TRIGGERED: 200,
  POLICY_CHECK: 220,
  CAA_PRECHECK: 180,
  CSR_GENERATED: 450,
  CA_SUBMITTED: 850,
  CA_VALIDATING: 2500,
  CA_ISSUED: 1200,
  PFX_BUNDLED: 400,
  INSTALLED: 900,
  BINDING_UPDATED: 350,
  VERIFIED_LIVE: 500,
  FORTIMANAGER_SYNCED: 600,
  DELIVERED: 300,
}

const STATUS_BY_STEP: Record<string, RequestStatus> = {
  AUTO_RENEWAL_TRIGGERED: 'SUBMITTED',
  POLICY_CHECK: 'POLICY_CHECK',
  CAA_PRECHECK: 'POLICY_CHECK',
  CSR_GENERATED: 'CSR_GENERATED',
  CA_SUBMITTED: 'CA_SUBMITTED',
  CA_VALIDATING: 'CA_VALIDATING',
  CA_ISSUED: 'CA_ISSUED',
  PFX_BUNDLED: 'BUNDLING',
  INSTALLED: 'INSTALLING',
  BINDING_UPDATED: 'BINDING',
  VERIFIED_LIVE: 'SYNCING',
  FORTIMANAGER_SYNCED: 'SYNCING',
  DELIVERED: 'DELIVERED',
}

const AUDIT_KIND_FOR_STEP: Record<TimelineKind, AuditKind> = {
  REQUEST_SUBMITTED: 'request',
  AUTO_RENEWAL_TRIGGERED: 'renewal',
  POLICY_CHECK: 'policy',
  CAA_PRECHECK: 'policy',
  CSR_GENERATED: 'ca',
  CA_SUBMITTED: 'ca',
  CA_VALIDATING: 'ca',
  CA_ISSUED: 'ca',
  PFX_BUNDLED: 'deliver',
  INSTALLED: 'install',
  BINDING_UPDATED: 'bind',
  VERIFIED_LIVE: 'verify',
  FORTIMANAGER_SYNCED: 'deliver',
  DELIVERED: 'deliver',
  RENEWAL_SCHEDULED: 'renewal',
  RENEWED: 'renewal',
  REVOKED: 'revocation',
  EXCEPTION: 'exception',
}

// ========== Audit log ==========

let auditLog: AuditLogEntry[] = [...SEED_AUDIT_LOG].sort(
  (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
)

type AuditSubscriber = (entries: AuditLogEntry[]) => void
const auditSubscribers = new Set<AuditSubscriber>()

function notifyAudit() {
  auditSubscribers.forEach((fn) => fn([...auditLog]))
}

export function subscribeAuditLog(fn: AuditSubscriber) {
  auditSubscribers.add(fn)
  fn([...auditLog])
  return () => {
    auditSubscribers.delete(fn)
  }
}

function appendAudit(entry: Omit<AuditLogEntry, 'id' | 'at'> & { at?: string }) {
  const full: AuditLogEntry = {
    ...entry,
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    at: entry.at ?? new Date().toISOString(),
  }
  auditLog = [full, ...auditLog]
  notifyAudit()
  window.dispatchEvent(
    new CustomEvent('certflow:audit', { detail: full }),
  )
}

function hashish(s: string): string {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) | 0
  return Math.abs(h).toString(16).padStart(8, '0').slice(0, 8)
}

export async function getCertificateLogs(
  certId: string,
): Promise<AuditLogEntry[]> {
  await delay(120)
  return auditLog.filter((e) => e.certId === certId)
}

export async function listAllLogs(
  opts: { agency?: AgencyCode; kind?: AuditKind; query?: string; limit?: number } = {},
): Promise<AuditLogEntry[]> {
  await delay(120)
  let list = auditLog
  if (opts.agency) list = list.filter((e) => e.agency === opts.agency)
  if (opts.kind) list = list.filter((e) => e.kind === opts.kind)
  if (opts.query) {
    const q = opts.query.toLowerCase()
    list = list.filter(
      (e) =>
        e.event.toLowerCase().includes(q) ||
        e.actor.toLowerCase().includes(q) ||
        (e.detail ?? '').toLowerCase().includes(q),
    )
  }
  return list.slice(0, opts.limit ?? 500)
}

// ========== Smart defaults ==========

export interface UserIdentity {
  email: string
  agency: AgencyCode
  name: string
  role: 'agency' | 'its-admin'
}

// Demo identity (in real app would come from Cognito)
const DEMO_IDENTITY: UserIdentity = {
  email: 'certs@mda.ms.gov',
  agency: 'MDA',
  name: 'Agency User',
  role: 'its-admin',
}

export function getCurrentIdentity(): UserIdentity {
  return DEMO_IDENTITY
}

export function inferRequestDefaults(
  domain: string,
  identity: UserIdentity = DEMO_IDENTITY,
): {
  agency: AgencyCode
  contactEmail: string
  certType: CertType
  serverType: ServerType
} {
  const isInternal = /(^|\.)internal\.|(^|\.)private\./.test(
    domain.toLowerCase(),
  )
  const certType: CertType = isInternal ? 'Internal' : 'External'
  const serverType: ServerType = /(^|\.)portal\./.test(domain.toLowerCase())
    ? 'Nginx'
    : /(^|\.)lb\.|(^|\.)gw\./.test(domain.toLowerCase())
      ? 'F5'
      : 'IIS'
  return {
    agency: identity.agency,
    contactEmail: identity.email,
    certType,
    serverType,
  }
}

export async function caaPreflight(
  domain: string,
): Promise<{ ok: boolean; caaRecord: string; allowed: string[] }> {
  await delay(180)
  const restricted = CAA_RESTRICTED_DOMAINS[domain.toLowerCase()]
  if (restricted) {
    return {
      ok: false,
      caaRecord: `0 issue "${restricted}"`,
      allowed: [restricted],
    }
  }
  return {
    ok: true,
    caaRecord: '0 issue "globalsign.com"\n0 issue "digicert.com"',
    allowed: ['globalsign.com', 'digicert.com'],
  }
}

export function getPolicyEvaluation(
  domain: string,
  agency: AgencyCode,
): PolicyEvaluation {
  const isInternal = /(^|\.)internal\./.test(domain.toLowerCase())
  return {
    domain,
    matchedAllowlist: isInternal
      ? `^[a-z0-9-]+\\.internal\\.${agency.toLowerCase()}\\.ms\\.gov$`
      : `^[a-z0-9-]+\\.(ms\\.gov|k12\\.ms\\.us)$`,
    caaRecord: '0 issue "globalsign.com", 0 issue "digicert.com"',
    agencyQuotaUsed: 12,
    agencyQuotaLimit: 50,
    rateLimitUsed: 3,
    rateLimitLimit: 20,
    wildcardAllowed: false,
    evaluatedAt: new Date().toISOString(),
  }
}

void hashish

function nextIso(base: string, ms: number): string {
  return new Date(new Date(base).getTime() + ms).toISOString()
}

function updateRequest(id: string, patch: Partial<CertRequest>) {
  requests = requests.map((r) => (r.id === id ? { ...r, ...patch } : r))
}

function seedCertFromRequest(req: CertRequest): Certificate {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 200 * 86400000).toISOString()
  const ca = req.ca ?? 'GlobalSign'
  const serialHex = Array.from({ length: 8 }, () =>
    Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase(),
  ).join(':')
  const fingerprint = Array.from({ length: 20 }, () =>
    Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase(),
  ).join(':')
  return {
    id: `c-new-${req.id}`,
    domain: req.domain,
    san: [],
    agency: req.agency,
    ca,
    type: req.certType,
    issuedAt: now.toISOString(),
    expiresAt,
    status: 'ACTIVE',
    serial: serialHex,
    fingerprint,
    issuer:
      ca === 'GlobalSign'
        ? 'CN=GlobalSign Atlas R3 DV TLS CA 2025, O=GlobalSign nv-sa, C=BE'
        : ca === 'DigiCert'
          ? 'CN=DigiCert Global G2 TLS RSA SHA256 2020, O=DigiCert Inc, C=US'
          : 'CN=Entrust Certification Authority - L1K, O=Entrust Inc., C=US',
    keyAlgorithm: 'RSA',
    keySize: 2048,
  }
}

function onDelivered(requestId: string) {
  const req = requests.find((r) => r.id === requestId)
  if (!req) return
  if (certs.some((c) => c.id === `c-new-${req.id}`)) return
  const cert = seedCertFromRequest(req)
  certs = [cert, ...certs]
  useAutopilotStore.getState().highlightCert(cert.id)
  appendAudit({
    certId: cert.id,
    requestId: req.id,
    agency: req.agency,
    kind: 'deliver',
    event: req.renewalOf
      ? 'Certificate renewed · agency notified'
      : 'Certificate delivered · cert live and serving',
    actor: 'DeliverToAgency Lambda',
    severity: 'info',
    detail: `Domain: ${req.domain} · CA: ${req.ca ?? 'GlobalSign'} · tracking ${req.trackingId}`,
  })
  if (_slackConnected) {
    window.dispatchEvent(
      new CustomEvent('certflow:cert-delivered', {
        detail: {
          requestId,
          certId: cert.id,
          domain: req.domain,
          agency: req.agency,
          trackingId: req.trackingId,
        },
      }),
    )
  }
  void agencyByCode
}

function pushStepAudit(
  requestId: string,
  step: PipelineStep,
  certIdOverride?: string,
) {
  const req = requests.find((r) => r.id === requestId)
  const certId =
    certIdOverride ??
    certs.find((c) => c.id === `c-new-${requestId}` || c.id === req?.renewalOf)
      ?.id ??
    req?.renewalOf ??
    null
  appendAudit({
    certId,
    requestId,
    agency: req?.agency ?? null,
    kind: AUDIT_KIND_FOR_STEP[step.kind],
    event: step.label,
    actor: step.actor,
    severity:
      step.status === 'failed'
        ? 'error'
        : step.kind === 'AUTO_RENEWAL_TRIGGERED'
          ? 'warn'
          : 'info',
    detail: step.note,
  })
}

function runProgression(requestId: string, startedAt: string) {
  const steps = timelines.get(requestId)
  if (!steps) return
  let cursor = 1
  let elapsed = 0

  const tick = () => {
    if (!timelines.has(requestId)) return
    const current = timelines.get(requestId)!
    if (cursor >= current.length) return

    current[cursor] = { ...current[cursor], status: 'active' }
    timelines.set(requestId, [...current])
    updateRequest(requestId, {
      status: STATUS_BY_STEP[current[cursor].kind] ?? 'SUBMITTED',
    })
    notify(requestId)

    const dur = STEP_DURATIONS_MS[current[cursor].kind] ?? 500
    setTimeout(() => {
      const after = timelines.get(requestId)
      if (!after) return
      if (after[cursor].status === 'failed') return
      elapsed += dur
      after[cursor] = {
        ...after[cursor],
        status: 'done',
        at: nextIso(startedAt, elapsed),
        durationMs: dur,
      }
      timelines.set(requestId, [...after])
      notify(requestId)
      pushStepAudit(requestId, after[cursor])
      cursor++
      if (cursor < after.length) {
        tick()
      } else {
        updateRequest(requestId, { status: 'DELIVERED' })
        onDelivered(requestId)
        notify(requestId)
      }
    }, dur)
  }

  tick()
}

function markException(
  requestId: string,
  reason: string,
  remediation?: string,
) {
  const steps = timelines.get(requestId)
  if (!steps) return
  const idx = steps.findIndex((s) => s.status === 'active')
  const cutAt = idx === -1 ? steps.findIndex((s) => s.status === 'pending') : idx
  const now = new Date().toISOString()
  const next = steps.map((s, i) => {
    if (i === cutAt) return { ...s, status: 'failed' as const, at: now, note: reason }
    if (i > cutAt && cutAt !== -1) return { ...s, status: 'pending' as const }
    return s
  })
  // append an EXCEPTION step so the timeline visibly ends at the fail state
  next.push({
    kind: 'EXCEPTION',
    label: 'Routed to exception queue',
    actor: 'ITS Admin',
    at: now,
    status: 'active',
    note: remediation,
  })
  timelines.set(requestId, next)
  updateRequest(requestId, {
    status: 'EXCEPTION',
    exceptionReason: reason,
    exceptionRemediation: remediation,
  })
  notify(requestId)
}

export async function listCertificates(): Promise<Certificate[]> {
  await delay(250)
  return certs
}

function recomputeTenantCounts(code: AgencyCode) {
  const t = tenants.find((x) => x.code === code)
  if (!t) return
  t.activeCerts = certs.filter(
    (c) => c.agency === code && (c.status === 'ACTIVE' || c.status === 'EXPIRING_SOON'),
  ).length
  t.pendingCerts = requests.filter(
    (r) =>
      r.agency === code &&
      r.status !== 'DELIVERED' &&
      r.status !== 'REJECTED' &&
      r.status !== 'EXCEPTION',
  ).length
  t.exceptions = requests.filter(
    (r) => r.agency === code && r.status === 'EXCEPTION',
  ).length
}

export async function listTenants(): Promise<Tenant[]> {
  await delay(180)
  tenants.forEach((t) => recomputeTenantCounts(t.code))
  return [...tenants]
}

export async function getTenant(code: AgencyCode): Promise<Tenant | null> {
  await delay(140)
  recomputeTenantCounts(code)
  return tenants.find((t) => t.code === code) ?? null
}

export async function listPolicies(): Promise<PolicySet[]> {
  await delay(120)
  return [...policies]
}

export async function assignPolicyToTenant(
  code: AgencyCode,
  policyId: string,
): Promise<Tenant | null> {
  await delay(250)
  const policy = policies.find((p) => p.id === policyId)
  const t = tenants.find((x) => x.code === code)
  if (!policy || !t) return null
  t.policyId = policyId
  t.tier = policy.tier
  return { ...t }
}

export async function updateTenantQuota(
  code: AgencyCode,
  quotaLimit: number,
): Promise<Tenant | null> {
  await delay(220)
  const t = tenants.find((x) => x.code === code)
  if (!t) return null
  t.quotaLimit = Math.max(1, Math.round(quotaLimit))
  return { ...t }
}

export async function listIntegrations(): Promise<Integration[]> {
  await delay(160)
  return integrations.map((i) => ({
    ...i,
    config: i.config.map((c) => ({ ...c })),
    recent: i.recent.map((r) => ({ ...r })),
  }))
}

export async function getIntegration(id: string): Promise<Integration | null> {
  await delay(120)
  const found = integrations.find((i) => i.id === id)
  return found ? { ...found, config: found.config.map((c) => ({ ...c })), recent: found.recent.map((r) => ({ ...r })) } : null
}

export async function toggleIntegration(
  id: string,
  enabled: boolean,
): Promise<Integration | null> {
  await delay(280)
  const i = integrations.find((x) => x.id === id)
  if (!i) return null
  if (i.status === 'available') return null
  i.enabled = enabled
  if (!enabled && i.status === 'connected') {
    i.recent.unshift({
      at: new Date().toISOString(),
      message: `Integration disabled by ${getCurrentIdentity().email}`,
      severity: 'warn',
    })
  } else if (enabled) {
    i.recent.unshift({
      at: new Date().toISOString(),
      message: 'Integration re-enabled · forwarding resumed',
      severity: 'info',
    })
  }
  return { ...i, config: i.config.map((c) => ({ ...c })), recent: i.recent.map((r) => ({ ...r })) }
}

export async function testIntegration(
  id: string,
): Promise<{ ok: boolean; latencyMs: number; message: string } | null> {
  const i = integrations.find((x) => x.id === id)
  if (!i) return null
  await delay(700 + Math.random() * 500)
  const ok = i.status !== 'error'
  const latencyMs = Math.round(60 + Math.random() * 240)
  const message = ok
    ? `Reachable in ${latencyMs}ms · auth OK · sample event delivered`
    : 'Connection refused · check credentials'
  i.recent.unshift({
    at: new Date().toISOString(),
    message: `Test connection · ${message}`,
    severity: ok ? 'info' : 'error',
  })
  if (ok) i.lastSyncAt = new Date().toISOString()
  return { ok, latencyMs, message }
}

export async function connectIntegration(
  id: string,
): Promise<Integration | null> {
  await delay(900)
  const i = integrations.find((x) => x.id === id)
  if (!i || i.status !== 'available') return null
  i.status = 'connected'
  i.enabled = true
  i.configuredAt = new Date().toISOString()
  i.lastSyncAt = new Date().toISOString()
  if (id === 'slack') _slackConnected = true
  i.recent.unshift({
    at: new Date().toISOString(),
    message: `Connected by ${getCurrentIdentity().email} · initial handshake OK`,
    severity: 'info',
  })
  return { ...i, config: i.config.map((c) => ({ ...c })), recent: i.recent.map((r) => ({ ...r })) }
}

export async function getReportSummary(): Promise<ReportSummary> {
  await delay(220)
  const ytdIssued = SEED_AGENCY_ISSUANCE.reduce((s, a) => s + a.issued, 0)
  const ytdCostUsd = SEED_AGENCY_ISSUANCE.reduce((s, a) => s + a.costUsd, 0)
  return {
    ytdIssued,
    ytdCostUsd,
    automationRatePct: 99.2,
    slaPct: 99.7,
    exceptionsResolvedPct: 94,
    medianResolutionMin: 4,
    monthly: SEED_MONTHLY_ISSUANCE.map((m) => ({ ...m })),
    byAgency: SEED_AGENCY_ISSUANCE.map((a) => ({ ...a })),
    slaSteps: SEED_SLA_STEPS.map((s) => ({ ...s })),
    attestations: attestations.map((a) => ({ ...a })),
    scheduled: scheduledReports.map((r) => ({ ...r, recipients: [...r.recipients] })),
  }
}

export async function regenerateAttestation(
  id: string,
): Promise<AttestationPack | null> {
  await delay(1200)
  const a = attestations.find((x) => x.id === id)
  if (!a) return null
  a.lastGeneratedAt = new Date().toISOString()
  a.status = a.controlsCovered === a.totalControls ? 'current' : 'in-progress'
  return { ...a }
}

export async function toggleScheduledReport(
  id: string,
): Promise<ScheduledReport | null> {
  await delay(220)
  const r = scheduledReports.find((x) => x.id === id)
  if (!r) return null
  r.enabled = !r.enabled
  return { ...r, recipients: [...r.recipients] }
}

export async function runScheduledReportNow(
  id: string,
): Promise<ScheduledReport | null> {
  await delay(900)
  const r = scheduledReports.find((x) => x.id === id)
  if (!r) return null
  r.lastRunAt = new Date().toISOString()
  return { ...r, recipients: [...r.recipients] }
}

export async function getCertificate(
  id: string,
): Promise<{ cert: Certificate; timeline: TimelineEvent[] } | null> {
  await delay(200)
  const cert = certs.find((c) => c.id === id)
  if (!cert) return null
  return { cert, timeline: SEED_TIMELINES[id] ?? [] }
}

export async function listRequests(): Promise<CertRequest[]> {
  await delay(200)
  return requests
}

export async function getRequestByTrackingId(
  trackingId: string,
): Promise<CertRequest | null> {
  return requests.find((r) => r.trackingId === trackingId) ?? null
}

export async function createRequest(
  input: Omit<
    CertRequest,
    'id' | 'trackingId' | 'status' | 'createdAt' | 'exceptionReason' | 'exceptionRemediation'
  >,
): Promise<CertRequest> {
  await delay(400)
  const createdAt = new Date().toISOString()
  const trackingId = `CF-2026-${String(new Date().getMonth() + 1).padStart(2, '0')}${String(
    new Date().getDate(),
  ).padStart(2, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
  const id = `r-${Date.now()}`

  const isWildcard = input.domain.startsWith('*.')
  const caaRestrictedCa = CAA_RESTRICTED_DOMAINS[input.domain.toLowerCase()]
  const shouldException = !breakGlassEnabled || isWildcard || !!caaRestrictedCa

  const req: CertRequest = {
    ...input,
    id,
    trackingId,
    status: shouldException ? 'EXCEPTION' : 'POLICY_CHECK',
    createdAt,
    csrUrl: '#demo-csr',
    initiatedBy: input.initiatedBy ?? 'user',
  }

  if (shouldException) {
    let reason = 'Wildcard CN requires human approval'
    let remediation = 'Review the business case and approve or reject'
    let code: CertRequest['exceptionCode'] = 'POLICY_WILDCARD'
    if (!breakGlassEnabled) {
      reason = 'Automation paused by ITS admin'
      remediation = 'Re-enable automation or approve override manually'
      code = 'POLICY_WILDCARD'
    } else if (caaRestrictedCa) {
      reason = 'CAA record restricts issuance to another CA'
      remediation = `Failover to ${caaRestrictedCa} or update CAA record and retry`
      code = 'CAA_MISMATCH'
      req.failoverCa = caaRestrictedCa
      req.allowedFallbacks = ['failover-ca', 'reject']
    } else if (isWildcard) {
      req.allowedFallbacks = ['approve-override', 'reject']
    }
    req.exceptionReason = reason
    req.exceptionRemediation = remediation
    req.exceptionCode = code
  }

  requests = [req, ...requests]
  const pipeline = buildPendingPipeline(createdAt, {
    certType: req.certType,
    ca: req.ca,
    serverType: req.serverType,
  })
  timelines.set(id, pipeline)
  notify(id)
  appendAudit({
    certId: null,
    requestId: id,
    agency: req.agency,
    kind: 'request',
    event: shouldException ? 'Request received · routed to exception queue' : 'Request received',
    actor: req.contactEmail,
    severity: shouldException ? 'warn' : 'info',
    detail: `${req.domain} · ${req.certType} · ${req.serverType}`,
  })

  if (shouldException) {
    setTimeout(() => {
      markException(id, req.exceptionReason!, req.exceptionRemediation)
    }, 300)
  } else {
    setTimeout(() => runProgression(id, createdAt), 200)
  }

  return req
}

export async function renewCertificate(
  certId: string,
  opts: { initiatedBy?: 'user' | 'scheduler' | 'admin'; autoRenewal?: boolean } = {},
): Promise<CertRequest | null> {
  await delay(250)
  const cert = certs.find((c) => c.id === certId)
  if (!cert) return null
  const createdAt = new Date().toISOString()
  const trackingId = `CF-2026-${String(new Date().getMonth() + 1).padStart(2, '0')}${String(
    new Date().getDate(),
  ).padStart(2, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}-R`
  const id = `r-renew-${Date.now()}`
  const agencyMeta = agencyByCode(cert.agency)
  const req: CertRequest = {
    id,
    trackingId,
    domain: cert.domain,
    agency: cert.agency,
    serverType: 'IIS',
    certType: cert.type,
    contactEmail: agencyMeta.contactEmail,
    justification: `Scheduled renewal for ${cert.domain} · current cert expires ${cert.expiresAt?.slice(0, 10) ?? 'soon'}`,
    status: 'POLICY_CHECK',
    createdAt,
    csrUrl: '#demo-csr',
    renewalOf: cert.id,
    ca: cert.ca,
    initiatedBy: opts.initiatedBy ?? 'user',
    targets: [cert.domain],
  }
  requests = [req, ...requests]
  const pipeline = buildPendingPipeline(createdAt, {
    certType: req.certType,
    ca: req.ca,
    serverType: req.serverType,
    autoRenewal: opts.autoRenewal,
  })
  timelines.set(id, pipeline)
  notify(id)
  appendAudit({
    certId: cert.id,
    requestId: id,
    agency: req.agency,
    kind: 'renewal',
    event: opts.autoRenewal
      ? 'Auto-renewal triggered by scheduler'
      : 'Renewal requested',
    actor: opts.autoRenewal
      ? 'CertFlow Scheduler Lambda'
      : opts.initiatedBy === 'admin'
        ? 'its.admin@ms.gov'
        : req.contactEmail,
    severity: 'info',
    detail: `Tracking ${req.trackingId} · renews ${cert.id}`,
  })
  setTimeout(() => runProgression(id, createdAt), 200)
  return req
}

export async function revokeCertificate(
  certId: string,
  reason: string,
  detail?: string,
): Promise<Certificate | null> {
  await delay(400)
  const cert = certs.find((c) => c.id === certId)
  if (!cert) return null
  certs = certs.map((c) =>
    c.id === certId ? { ...c, status: 'REVOKED' } : c,
  )
  appendAudit({
    certId: cert.id,
    requestId: null,
    agency: cert.agency,
    kind: 'revocation',
    event: `Certificate revoked · ${reason}`,
    actor: 'its.admin@ms.gov',
    severity: 'warn',
    detail:
      detail ??
      `Domain: ${cert.domain} · serial ${cert.serial} · CRL update queued`,
  })
  return certs.find((c) => c.id === certId) ?? null
}

export function getDemoAutoRenewAt(cert: Certificate): string | null {
  if (!cert.expiresAt) return null
  return new Date(
    new Date(cert.expiresAt).getTime() - 30 * 86400000,
  ).toISOString()
}

export function simulateException(
  requestId: string,
  reason: string,
  remediation?: string,
) {
  markException(requestId, reason, remediation)
}

export async function approveOverride(requestId: string) {
  await delay(400)
  const req = requests.find((r) => r.id === requestId)
  if (!req) return
  const createdAt = new Date().toISOString()
  const pipeline = buildPendingPipeline(createdAt, {
    certType: req.certType,
    ca: req.ca,
    serverType: req.serverType,
  })
  // mark the first two as done (already checked + approved)
  pipeline[0] = { ...pipeline[0], status: 'done', at: createdAt }
  pipeline[1] = {
    ...pipeline[1],
    status: 'done',
    at: createdAt,
    note: 'Overridden by ITS admin',
    actor: 'ITS Admin (override)',
  }
  timelines.set(requestId, pipeline)
  updateRequest(requestId, {
    status: 'CSR_GENERATED',
    exceptionReason: undefined,
    exceptionRemediation: undefined,
  })
  notify(requestId)
  setTimeout(() => {
    const steps = timelines.get(requestId)
    if (!steps) return
    // resume from step 2
    let cursor = 2
    let elapsed = 0
    const tick = () => {
      const current = timelines.get(requestId)
      if (!current || cursor >= current.length) {
        updateRequest(requestId, { status: 'DELIVERED' })
        onDelivered(requestId)
        notify(requestId)
        return
      }
      current[cursor] = { ...current[cursor], status: 'active' }
      timelines.set(requestId, [...current])
      updateRequest(requestId, {
        status: STATUS_BY_STEP[current[cursor].kind] ?? 'SUBMITTED',
      })
      notify(requestId)
      const dur = STEP_DURATIONS_MS[current[cursor].kind] ?? 500
      setTimeout(() => {
        const after = timelines.get(requestId)
        if (!after) return
        elapsed += dur
        after[cursor] = {
          ...after[cursor],
          status: 'done',
          at: nextIso(createdAt, elapsed),
          durationMs: dur,
        }
        timelines.set(requestId, [...after])
        notify(requestId)
        cursor++
        tick()
      }, dur)
    }
    tick()
  }, 200)
}

export async function rejectException(requestId: string) {
  await delay(300)
  updateRequest(requestId, { status: 'REJECTED' })
  const steps = timelines.get(requestId)
  if (steps) {
    timelines.set(
      requestId,
      steps.map((s, i) =>
        i === steps.length - 1
          ? {
              ...s,
              status: 'failed',
              label: 'Rejected by ITS admin',
              note: 'Request will not be fulfilled',
            }
          : s,
      ),
    )
    notify(requestId)
  }
}

function resumeFromStep(
  requestId: string,
  startCursor: number,
  opts: { caOverride?: string; resumeNote?: string } = {},
) {
  const req = requests.find((r) => r.id === requestId)
  if (!req) return
  const createdAt = new Date().toISOString()
  const pipeline = buildPendingPipeline(createdAt, {
    certType: req.certType,
    ca: opts.caOverride ?? req.ca,
    serverType: req.serverType,
  })
  // mark earlier steps done
  for (let i = 0; i < startCursor; i++) {
    pipeline[i] = { ...pipeline[i], status: 'done', at: createdAt }
  }
  // apply CA override on downstream steps' actors
  if (opts.caOverride) {
    pipeline.forEach((step) => {
      if (
        step.kind === 'CA_SUBMITTED' ||
        step.kind === 'CA_VALIDATING' ||
        step.kind === 'CA_ISSUED'
      ) {
        step.actor = step.actor.replace(/GlobalSign/g, opts.caOverride!)
      }
    })
  }
  if (opts.resumeNote) {
    pipeline[startCursor - 1] = {
      ...pipeline[startCursor - 1],
      note: opts.resumeNote,
      actor: 'ITS Admin (override)',
    }
  }
  timelines.set(requestId, pipeline)
  updateRequest(requestId, {
    status: STATUS_BY_STEP[pipeline[startCursor]?.kind] ?? 'SUBMITTED',
    exceptionCode: undefined,
    exceptionReason: undefined,
    exceptionRemediation: undefined,
    exceptionDetail: undefined,
    retry: undefined,
    allowedFallbacks: undefined,
    failoverCa: undefined,
    ca: opts.caOverride ?? req.ca,
  })
  notify(requestId)

  setTimeout(() => {
    let cursor = startCursor
    let elapsed = 0
    const tick = () => {
      const current = timelines.get(requestId)
      if (!current || cursor >= current.length) {
        updateRequest(requestId, { status: 'DELIVERED' })
        onDelivered(requestId)
        notify(requestId)
        return
      }
      current[cursor] = { ...current[cursor], status: 'active' }
      timelines.set(requestId, [...current])
      updateRequest(requestId, {
        status: STATUS_BY_STEP[current[cursor].kind] ?? 'SUBMITTED',
      })
      notify(requestId)
      const dur = STEP_DURATIONS_MS[current[cursor].kind] ?? 500
      setTimeout(() => {
        const after = timelines.get(requestId)
        if (!after) return
        elapsed += dur
        after[cursor] = {
          ...after[cursor],
          status: 'done',
          at: nextIso(createdAt, elapsed),
          durationMs: dur,
        }
        timelines.set(requestId, [...after])
        notify(requestId)
        cursor++
        tick()
      }, dur)
    }
    tick()
  }, 200)
}

export async function retryExceptionNow(requestId: string) {
  await delay(300)
  resumeFromStep(requestId, 4, {
    resumeNote: 'Manual retry · DNS admin confirmed propagation',
  })
}

export async function failoverToCa(requestId: string, targetCa: string) {
  await delay(400)
  resumeFromStep(requestId, 3, {
    caOverride: targetCa,
    resumeNote: `Failover · re-submitted to ${targetCa}`,
  })
}

export async function extendTimeout(requestId: string) {
  await delay(250)
  const req = requests.find((r) => r.id === requestId)
  if (!req?.retry) return
  const extended: RetryState = {
    ...req.retry,
    nextRetryAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    lastError: req.retry.lastError,
  }
  updateRequest(requestId, {
    retry: extended,
    exceptionRemediation:
      'Timeout extended to 10 minutes · next retry rescheduled',
  })
  notify(requestId)
}

export async function getDashboardSummary() {
  await delay(150)
  const total = certs.length
  const expiring30 = certs.filter((c) => c.status === 'EXPIRING_SOON').length
  const pendingCa = requests.filter((r) =>
    ['POLICY_CHECK', 'CSR_GENERATED', 'CA_SUBMITTED', 'CA_VALIDATING', 'CA_ISSUED', 'BUNDLING'].includes(
      r.status,
    ),
  ).length
  const expired = certs.filter((c) => c.status === 'EXPIRED').length
  const exceptions = requests.filter((r) => r.status === 'EXCEPTION').length
  const delivered = requests.filter((r) => r.status === 'DELIVERED').length
  const autoIssued =
    delivered +
    expiring30 +
    certs.filter((c) => c.status === 'ACTIVE').length
  const totalHandled = autoIssued + exceptions
  // Last-24h recovery telemetry (mocked but realistic for demo)
  const selfHealed = 3
  return {
    total,
    expiring30,
    pendingCa,
    expired,
    exceptions,
    autoIssued,
    selfHealed,
    totalHandled,
    automationRatePct:
      totalHandled === 0 ? 100 : Math.round((autoIssued / totalHandled) * 100),
  }
}

// Legacy — kept so any old references don't break; routes to new pipeline.
export async function uploadCerMock(requestId: string): Promise<void> {
  await delay(400)
  updateRequest(requestId, { status: 'DELIVERED' })
}
