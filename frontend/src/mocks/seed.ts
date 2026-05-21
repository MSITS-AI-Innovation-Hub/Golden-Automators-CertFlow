import type {
  Agency,
  AgencyCode,
  AgencyIssuance,
  AttestationPack,
  AuditLogEntry,
  CertRequest,
  Certificate,
  Integration,
  MonthlyIssuance,
  PipelineStep,
  PolicySet,
  ScheduledReport,
  SlaBreakdown,
  Tenant,
  TimelineEvent,
} from '../types'

const TODAY = new Date('2026-04-19T09:00:00Z')

function addDays(base: Date, days: number): string {
  const d = new Date(base)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString()
}

function isoAgo(days: number): string {
  return addDays(TODAY, -days)
}

function isoAgoMs(ms: number): string {
  return new Date(TODAY.getTime() - ms).toISOString()
}

export const AGENCIES: Agency[] = [
  { code: 'MDA', name: 'Mississippi Development Authority', contactEmail: 'certs@mda.ms.gov' },
  { code: 'DFA', name: 'Dept. of Finance & Administration', contactEmail: 'it@dfa.ms.gov' },
  { code: 'MDOT', name: 'Mississippi Dept. of Transportation', contactEmail: 'security@mdot.ms.gov' },
  { code: 'ITS', name: 'Mississippi Dept. of IT Services', contactEmail: 'pki@its.ms.gov' },
  { code: 'MDE', name: 'Mississippi Dept. of Education', contactEmail: 'admin@mde.k12.ms.us' },
  { code: 'MSMD', name: 'Mississippi Division of Medicaid', contactEmail: 'ops@medicaid.ms.gov' },
  { code: 'DPS', name: 'Dept. of Public Safety', contactEmail: 'net@dps.ms.gov' },
  { code: 'MDHS', name: 'Dept. of Human Services', contactEmail: 'systems@mdhs.ms.gov' },
  { code: 'AOC', name: 'Administrative Office of Courts', contactEmail: 'it@courts.ms.gov' },
  { code: 'MSVB', name: 'Mississippi State Veterans Board', contactEmail: 'webmaster@veterans.ms.gov' },
]

export const agencyByCode = (code: AgencyCode): Agency =>
  AGENCIES.find((a) => a.code === code) ?? AGENCIES[0]

interface SeedRow {
  id: string
  domain: string
  agency: AgencyCode
  daysLeft: number | null
  status: Certificate['status']
  issuedAgo: number
  type: Certificate['type']
  ca: string
  san?: string[]
}

const ROWS: SeedRow[] = [
  { id: 'c-001', domain: 'www.mississippi.org', agency: 'MDA', daysLeft: 6, status: 'EXPIRING_SOON', issuedAgo: 194, type: 'Internal', ca: 'GlobalSign' },
  { id: 'c-002', domain: 'portal.dfa.ms.gov', agency: 'DFA', daysLeft: 11, status: 'EXPIRING_SOON', issuedAgo: 189, type: 'Internal', ca: 'GlobalSign', san: ['dfa-portal.ms.gov'] },
  { id: 'c-003', domain: 'mdot.ms.gov', agency: 'MDOT', daysLeft: 28, status: 'EXPIRING_SOON', issuedAgo: 172, type: 'External', ca: 'Entrust', san: ['www.mdot.ms.gov', 'traffic.mdot.ms.gov'] },
  { id: 'c-004', domain: 'its.ms.gov', agency: 'ITS', daysLeft: 74, status: 'ACTIVE', issuedAgo: 126, type: 'External', ca: 'GlobalSign' },
  { id: 'c-005', domain: 'mdek12.org', agency: 'MDE', daysLeft: 112, status: 'ACTIVE', issuedAgo: 88, type: 'External', ca: 'DigiCert' },
  { id: 'c-006', domain: 'medicaid.ms.gov', agency: 'MSMD', daysLeft: 88, status: 'ACTIVE', issuedAgo: 112, type: 'Internal', ca: 'GlobalSign' },
  { id: 'c-007', domain: 'portal.mississippi.org', agency: 'MDA', daysLeft: 180, status: 'ACTIVE', issuedAgo: 0, type: 'Internal', ca: 'GlobalSign' },
  { id: 'c-008', domain: 'mail.mdhs.ms.gov', agency: 'MDHS', daysLeft: -3, status: 'EXPIRED', issuedAgo: 203, type: 'Internal', ca: 'Entrust' },
  { id: 'c-009', domain: 'courts.ms.gov', agency: 'AOC', daysLeft: 55, status: 'ACTIVE', issuedAgo: 145, type: 'External', ca: 'GlobalSign' },
  { id: 'c-010', domain: 'veterans.ms.gov', agency: 'MSVB', daysLeft: 143, status: 'ACTIVE', issuedAgo: 57, type: 'External', ca: 'DigiCert' },
  { id: 'c-011', domain: 'admin.mdot.ms.gov', agency: 'MDOT', daysLeft: 179, status: 'ACTIVE', issuedAgo: 0, type: 'Internal', ca: 'GlobalSign' },
]

function hex(seed: string, len: number): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  let out = ''
  for (let i = 0; i < len; i++) {
    h = (h * 1103515245 + 12345) | 0
    out += ((h >>> 16) & 0xff).toString(16).padStart(2, '0')
  }
  return out.toUpperCase()
}

function formatFingerprint(seed: string): string {
  const h = hex(seed, 20)
  return h.match(/.{2}/g)!.join(':')
}

export const SEED_CERTS: Certificate[] = ROWS.map((r) => ({
  id: r.id,
  domain: r.domain,
  san: r.san ?? [],
  agency: r.agency,
  ca: r.ca,
  type: r.type,
  issuedAt: isoAgo(r.issuedAgo),
  expiresAt: r.daysLeft === null ? null : addDays(TODAY, r.daysLeft),
  status: r.status,
  serial: hex(r.id + ':serial', 8).match(/.{2}/g)!.join(':'),
  fingerprint: formatFingerprint(r.id),
  issuer: r.ca === 'GlobalSign'
    ? 'CN=GlobalSign Atlas R3 DV TLS CA 2025, O=GlobalSign nv-sa, C=BE'
    : r.ca === 'Entrust'
      ? 'CN=Entrust Certification Authority - L1K, O=Entrust Inc., C=US'
      : 'CN=DigiCert Global G2 TLS RSA SHA256 2020, O=DigiCert Inc, C=US',
  keyAlgorithm: 'RSA',
  keySize: 2048,
}))

export const SEED_TIMELINES: Record<string, TimelineEvent[]> = Object.fromEntries(
  SEED_CERTS.map((c) => {
    const issuedDays = Math.round(
      (TODAY.getTime() - new Date(c.issuedAt!).getTime()) / 86400000,
    )
    const baseTs = new Date(c.issuedAt!).getTime()
    const offsetIso = (ms: number) => new Date(baseTs + ms).toISOString()
    const events: TimelineEvent[] = [
      { id: `${c.id}-e1`, certId: c.id, kind: 'REQUEST_SUBMITTED', at: offsetIso(0), actor: 'agency.demo@ms.gov' },
      { id: `${c.id}-e2`, certId: c.id, kind: 'POLICY_CHECK', at: offsetIso(250), actor: 'CheckPolicy Lambda', note: 'Domain allowlist · rate limit OK' },
      { id: `${c.id}-e3`, certId: c.id, kind: 'CSR_GENERATED', at: offsetIso(800), actor: 'GenerateCSR Lambda', note: 'RSA-2048 · key sealed in Secrets Manager' },
      { id: `${c.id}-e4`, certId: c.id, kind: 'CA_SUBMITTED', at: offsetIso(1800), actor: `SubmitToCA → ${c.ca}` },
      { id: `${c.id}-e5`, certId: c.id, kind: 'CA_VALIDATING', at: offsetIso(2100), actor: c.ca, note: `Pre-validated ${c.domain.split('.').slice(-2).join('.')}` },
      { id: `${c.id}-e6`, certId: c.id, kind: 'CA_ISSUED', at: offsetIso(5200), actor: `${c.ca} Atlas API` },
      { id: `${c.id}-e7`, certId: c.id, kind: 'PFX_BUNDLED', at: offsetIso(5750), actor: 'BundlePFX Lambda' },
      { id: `${c.id}-e8`, certId: c.id, kind: 'DELIVERED', at: offsetIso(6100), actor: 'DeliverToAgency Lambda', note: `Secure link sent to ${agencyByCode(c.agency).contactEmail}` },
    ]
    // voided timestamps to actual issuance day
    const deltaDays = issuedDays - 1 // first events happened a day before issuance
    if (deltaDays > 0) {
      // shift all "at" fields back by (deltaDays - 0) days relative to base to simulate realistic timing
      void deltaDays // the offsets already place events within ~6s of issuedAt
    }
    return [c.id, events]
  }),
)

const DELIVERED_PIPELINE = (
  domain: string,
  ca: string,
  baseIso: string,
  opts: { certType?: 'Internal' | 'External'; serverType?: string } = {},
): PipelineStep[] => {
  const base = new Date(baseIso).getTime()
  const iso = (ms: number) => new Date(base + ms).toISOString()
  const serverType = opts.serverType ?? 'IIS'
  const installActor =
    serverType === 'IIS'
      ? 'InstallToServer · WinRM + certlm'
      : serverType === 'F5'
        ? 'InstallToServer · F5 iControl REST'
        : 'InstallToServer · Ansible'
  const bindActor =
    serverType === 'IIS'
      ? 'BindSite · New-IISBinding'
      : 'BindSite · reload config'
  const steps: PipelineStep[] = [
    { kind: 'REQUEST_SUBMITTED', label: 'Request received', actor: 'CertFlow API', at: iso(0), status: 'done' },
    { kind: 'POLICY_CHECK', label: 'Policy & allowlist check', actor: 'CheckPolicy Lambda', at: iso(220), status: 'done', durationMs: 220, note: `${domain} ∈ allowlist · rate limit OK` },
    { kind: 'CSR_GENERATED', label: 'CSR + RSA-2048 keypair generated', actor: 'GenerateCSR Lambda', at: iso(670), status: 'done', durationMs: 450 },
    { kind: 'CA_SUBMITTED', label: 'CSR posted to CA', actor: `SubmitToCA → ${ca}`, at: iso(1520), status: 'done', durationMs: 850 },
    { kind: 'CA_VALIDATING', label: 'Domain validation (pre-validated *.ms.gov)', actor: ca, at: iso(4020), status: 'done', durationMs: 2500 },
    { kind: 'CA_ISSUED', label: 'Signed certificate retrieved', actor: 'RetrieveCert Lambda', at: iso(5220), status: 'done', durationMs: 1200 },
    { kind: 'PFX_BUNDLED', label: 'PFX bundled, one-time password sealed', actor: 'BundlePFX Lambda', at: iso(5620), status: 'done', durationMs: 400 },
    { kind: 'INSTALLED', label: 'Installed on target server', actor: installActor, at: iso(6520), status: 'done', durationMs: 900 },
    { kind: 'BINDING_UPDATED', label: 'Site binding updated', actor: bindActor, at: iso(6870), status: 'done', durationMs: 350 },
  ]
  if (opts.certType === 'External') {
    steps.push({
      kind: 'FORTIMANAGER_SYNCED',
      label: 'FortiManager synced',
      actor: 'FortiManager · REST API',
      at: iso(7470),
      status: 'done',
      durationMs: 600,
    })
  }
  steps.push({
    kind: 'DELIVERED',
    label: 'Agency notified · cert live',
    actor: 'DeliverToAgency Lambda',
    at: iso(opts.certType === 'External' ? 7770 : 7170),
    status: 'done',
    durationMs: 300,
  })
  return steps
}

const POLICY_FAIL_PIPELINE = (
  baseIso: string,
  reason: string,
  remediation: string,
): PipelineStep[] => {
  const base = new Date(baseIso).getTime()
  const iso = (ms: number) => new Date(base + ms).toISOString()
  return [
    { kind: 'REQUEST_SUBMITTED', label: 'Request received', actor: 'CertFlow API', at: iso(0), status: 'done' },
    { kind: 'POLICY_CHECK', label: 'Policy & allowlist check', actor: 'CheckPolicy Lambda', at: iso(250), status: 'failed', durationMs: 250, note: reason },
    { kind: 'CSR_GENERATED', label: 'CSR + RSA-2048 keypair generated', actor: 'GenerateCSR Lambda', at: null, status: 'pending' },
    { kind: 'CA_SUBMITTED', label: 'CSR posted to CA', actor: 'SubmitToCA Lambda', at: null, status: 'pending' },
    { kind: 'CA_VALIDATING', label: 'Domain validation', actor: 'GlobalSign', at: null, status: 'pending' },
    { kind: 'CA_ISSUED', label: 'Signed certificate retrieved', actor: 'RetrieveCert Lambda', at: null, status: 'pending' },
    { kind: 'PFX_BUNDLED', label: 'PFX bundled', actor: 'BundlePFX Lambda', at: null, status: 'pending' },
    { kind: 'DELIVERED', label: 'Delivered', actor: 'DeliverToAgency Lambda', at: null, status: 'pending' },
    { kind: 'EXCEPTION', label: 'Routed to exception queue', actor: 'ITS Admin', at: iso(250), status: 'active', note: remediation },
  ]
}

const DNS_FAIL_PIPELINE = (
  baseIso: string,
  remediation: string,
): PipelineStep[] => {
  const base = new Date(baseIso).getTime()
  const iso = (ms: number) => new Date(base + ms).toISOString()
  return [
    { kind: 'REQUEST_SUBMITTED', label: 'Request received', actor: 'CertFlow API', at: iso(0), status: 'done' },
    { kind: 'POLICY_CHECK', label: 'Policy & allowlist check', actor: 'CheckPolicy Lambda', at: iso(250), status: 'done', durationMs: 250 },
    { kind: 'CSR_GENERATED', label: 'CSR + RSA-2048 keypair generated', actor: 'GenerateCSR Lambda', at: iso(800), status: 'done', durationMs: 550 },
    { kind: 'CA_SUBMITTED', label: 'CSR posted to CA', actor: 'SubmitToCA Lambda → GlobalSign Atlas', at: iso(1800), status: 'done', durationMs: 1000 },
    { kind: 'CA_VALIDATING', label: 'Domain validation', actor: 'GlobalSign', at: iso(302000), status: 'failed', durationMs: 300000, note: 'TXT record _acme-challenge.grants.mississippi.org not found after 3 polls over 5 minutes · dns_lookup_failed' },
    { kind: 'CA_ISSUED', label: 'Signed certificate retrieved', actor: 'RetrieveCert Lambda', at: null, status: 'pending' },
    { kind: 'PFX_BUNDLED', label: 'PFX bundled', actor: 'BundlePFX Lambda', at: null, status: 'pending' },
    { kind: 'DELIVERED', label: 'Delivered', actor: 'DeliverToAgency Lambda', at: null, status: 'pending' },
    { kind: 'EXCEPTION', label: 'Auto-retry scheduled', actor: 'RetryScheduler Lambda', at: iso(302000), status: 'active', note: remediation },
  ]
}

const CAA_FAIL_PIPELINE = (
  baseIso: string,
  remediation: string,
): PipelineStep[] => {
  const base = new Date(baseIso).getTime()
  const iso = (ms: number) => new Date(base + ms).toISOString()
  return [
    { kind: 'REQUEST_SUBMITTED', label: 'Request received', actor: 'CertFlow API', at: iso(0), status: 'done' },
    { kind: 'POLICY_CHECK', label: 'Policy & allowlist check', actor: 'CheckPolicy Lambda', at: iso(250), status: 'done', durationMs: 250 },
    { kind: 'CSR_GENERATED', label: 'CSR + RSA-2048 keypair generated', actor: 'GenerateCSR Lambda', at: iso(800), status: 'done', durationMs: 550 },
    { kind: 'CA_SUBMITTED', label: 'CSR posted to CA', actor: 'SubmitToCA Lambda → GlobalSign Atlas', at: iso(1900), status: 'failed', durationMs: 1100, note: 'HTTP 400 · "CAA mismatch: mde.k12.ms.us authorizes only digicert.com"' },
    { kind: 'CA_VALIDATING', label: 'Domain validation', actor: 'GlobalSign', at: null, status: 'pending' },
    { kind: 'CA_ISSUED', label: 'Signed certificate retrieved', actor: 'RetrieveCert Lambda', at: null, status: 'pending' },
    { kind: 'PFX_BUNDLED', label: 'PFX bundled', actor: 'BundlePFX Lambda', at: null, status: 'pending' },
    { kind: 'DELIVERED', label: 'Delivered', actor: 'DeliverToAgency Lambda', at: null, status: 'pending' },
    { kind: 'EXCEPTION', label: 'Failover available', actor: 'ITS Admin', at: iso(1900), status: 'active', note: remediation },
  ]
}

const DNS_NEXT_RETRY = new Date(TODAY.getTime() + 134 * 1000).toISOString() // +2m14s
const DUPE_NEXT_RETRY = new Date(TODAY.getTime() + 47 * 60 * 1000).toISOString() // +47m

export const SEED_REQUESTS: CertRequest[] = [
  {
    id: 'r-001',
    trackingId: 'CF-2026-0418-A3F2',
    domain: '*.internal.mississippi.org',
    agency: 'MDA',
    serverType: 'IIS',
    certType: 'Internal',
    contactEmail: 'certs@mda.ms.gov',
    ca: 'GlobalSign',
    justification:
      'Wildcard for internal MDA services rolling out across multiple subdomains. Single wildcard simplifies load-balancer configuration and rotation.',
    status: 'EXCEPTION',
    createdAt: isoAgoMs(5 * 3600 * 1000),
    csrUrl: '#demo-csr',
    exceptionCode: 'POLICY_WILDCARD',
    exceptionReason: 'Wildcard CN requires GRC security review',
    exceptionDetail:
      'Policy rule WILDCARD_REQUIRES_APPROVAL: wildcard certificates exceed the blast radius allowed under policy MSTS-PKI-04. GRC sign-off required before CertFlow can request issuance.',
    exceptionRemediation:
      'Review the business case. Approve override to resume automated issuance, or reject if a non-wildcard alternative is preferred.',
    allowedFallbacks: ['approve-override', 'reject'],
  },
  {
    id: 'r-002',
    trackingId: 'CF-2026-0419-D8E2',
    domain: 'grants.mississippi.org',
    agency: 'MDA',
    serverType: 'IIS',
    certType: 'Internal',
    contactEmail: 'certs@mda.ms.gov',
    ca: 'GlobalSign',
    justification:
      'New MDA grants portal deployment. Cert needed for TLS on a fresh subdomain provisioned this morning.',
    status: 'EXCEPTION',
    createdAt: isoAgoMs(8 * 60 * 1000),
    csrUrl: '#demo-csr',
    exceptionCode: 'DNS_PROPAGATION',
    exceptionReason: 'DNS TXT record did not propagate in time',
    exceptionDetail:
      'GlobalSign polled _acme-challenge.grants.mississippi.org at 30s / 2m / 5m — TXT record not observed. MS DNS typically propagates within 2–3 minutes; 5% of requests exceed the 5m budget.',
    exceptionRemediation:
      'Auto-retry is scheduled. You can retry now if the DNS admin has confirmed the record, or extend the timeout for slow-propagating zones.',
    allowedFallbacks: ['retry-now', 'extend-timeout', 'reject'],
    retry: {
      attempt: 2,
      maxAttempts: 5,
      nextRetryAt: DNS_NEXT_RETRY,
      lastError: 'dns_lookup_failed · TXT _acme-challenge.grants.mississippi.org',
    },
  },
  {
    id: 'r-003',
    trackingId: 'CF-2026-0419-F5C1',
    domain: 'bizdev.mississippi.org',
    agency: 'MDA',
    serverType: 'IIS',
    certType: 'Internal',
    contactEmail: 'certs@mda.ms.gov',
    ca: 'GlobalSign',
    justification:
      'Business development portal upgrade — new subdomain for MDA internal access behind the agency LB.',
    status: 'EXCEPTION',
    createdAt: isoAgoMs(42 * 60 * 1000),
    csrUrl: '#demo-csr',
    exceptionCode: 'CAA_MISMATCH',
    exceptionReason: 'CAA record restricts issuance to DigiCert',
    exceptionDetail:
      'dig CAA mississippi.org → 0 issue "digicert.com". GlobalSign will refuse to issue while this CAA is in place. MDA previously operated on DigiCert; this CAA was never updated after the platform migration.',
    exceptionRemediation:
      'Two options: (a) CertFlow can fail this request over to the DigiCert pool — cert issues in seconds, or (b) DNS admin updates CAA to permit GlobalSign.',
    allowedFallbacks: ['failover-ca', 'reject'],
    failoverCa: 'DigiCert',
  },
  {
    id: 'r-004',
    trackingId: 'CF-2026-0419-B7C9',
    domain: 'portal.mississippi.org',
    agency: 'MDA',
    serverType: 'IIS',
    certType: 'Internal',
    contactEmail: 'certs@mda.ms.gov',
    ca: 'GlobalSign',
    justification:
      'Pre-emptive renewal for MDA portal. Current cert expires in 6 days.',
    status: 'DELIVERED',
    createdAt: isoAgoMs(2 * 3600 * 1000),
    csrUrl: '#demo-csr',
  },
  {
    id: 'r-005',
    trackingId: 'CF-2026-0419-C4D1',
    domain: 'admin.mdot.ms.gov',
    agency: 'MDOT',
    serverType: 'Nginx',
    certType: 'Internal',
    contactEmail: 'security@mdot.ms.gov',
    ca: 'GlobalSign',
    justification:
      'Admin console TLS replacement — new hostname for internal-only access.',
    status: 'DELIVERED',
    createdAt: isoAgoMs(3 * 3600 * 1000),
    csrUrl: '#demo-csr',
  },
]

// Convenience — the 3 live exceptions used elsewhere
export const EXCEPTION_IDS = ['r-001', 'r-002', 'r-003'] as const

void DUPE_NEXT_RETRY // reserved for future rate-limit scenario seed

export const SEED_REQUEST_TIMELINES: Record<string, PipelineStep[]> = {
  'r-001': POLICY_FAIL_PIPELINE(
    SEED_REQUESTS[0].createdAt,
    'Wildcard CN requires GRC security review',
    'Approve override resumes automated issuance · Reject cancels the request.',
  ),
  'r-002': DNS_FAIL_PIPELINE(
    SEED_REQUESTS[1].createdAt,
    'Auto-retry in 2m 14s (attempt 2/5) · Retry now available',
  ),
  'r-003': CAA_FAIL_PIPELINE(
    SEED_REQUESTS[2].createdAt,
    'Failover to DigiCert available · or update CAA record and retry',
  ),
  'r-004': DELIVERED_PIPELINE(
    SEED_REQUESTS[3].domain,
    'GlobalSign',
    SEED_REQUESTS[3].createdAt,
    {
      certType: SEED_REQUESTS[3].certType,
      serverType: SEED_REQUESTS[3].serverType,
    },
  ),
  'r-005': DELIVERED_PIPELINE(
    SEED_REQUESTS[4].domain,
    'GlobalSign',
    SEED_REQUESTS[4].createdAt,
    {
      certType: SEED_REQUESTS[4].certType,
      serverType: SEED_REQUESTS[4].serverType,
    },
  ),
}

export function daysLeft(iso: string | null): number | null {
  if (!iso) return null
  return Math.round((new Date(iso).getTime() - TODAY.getTime()) / 86400000)
}

export function today() {
  return TODAY
}

// ========== CAA restrictions (mock) ==========

// Any domain present here triggers a CAA_MISMATCH failure at the CAA_PRECHECK step.
// Value is the CA the domain's CAA record permits.
export const CAA_RESTRICTED_DOMAINS: Record<string, string> = {
  'records.mde.k12.ms.us': 'DigiCert',
  'caa-test.mde.k12.ms.us': 'DigiCert',
  'legacy.mdhs.ms.gov': 'Entrust',
}

// ========== Audit log seed ==========

// Generate per-cert audit events from each cert's issuedAt + the delivered pipeline.
// Also sprinkle in recent ops events (inspection, renewal scheduling).
function seedAuditForCert(cert: Certificate): AuditLogEntry[] {
  if (!cert.issuedAt) return []
  const base = new Date(cert.issuedAt).getTime()
  const iso = (ms: number) => new Date(base + ms).toISOString()
  const events: AuditLogEntry[] = [
    {
      id: `al-${cert.id}-01`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'request',
      event: 'Request received',
      actor: 'CertFlow API',
      at: iso(0),
      severity: 'info',
    },
    {
      id: `al-${cert.id}-02`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'policy',
      event: 'Policy & allowlist check passed',
      actor: 'CheckPolicy Lambda',
      at: iso(220),
      severity: 'info',
      detail: `${cert.domain} matched allowlist · rate limit OK`,
    },
    {
      id: `al-${cert.id}-03`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'policy',
      event: 'CAA pre-check passed',
      actor: 'CaaPreflight Lambda',
      at: iso(400),
      severity: 'info',
      detail: `CAA record allowed ${cert.ca}`,
    },
    {
      id: `al-${cert.id}-04`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'ca',
      event: 'CSR generated · RSA-2048 keypair sealed',
      actor: 'GenerateCSR Lambda',
      at: iso(850),
      severity: 'info',
      detail: `Key stored in Secrets Manager · certflow/privatekeys/${cert.id}`,
    },
    {
      id: `al-${cert.id}-05`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'ca',
      event: `CSR submitted to ${cert.ca}`,
      actor: `SubmitToCA → ${cert.ca}`,
      at: iso(1700),
      severity: 'info',
    },
    {
      id: `al-${cert.id}-06`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'ca',
      event: 'Domain validation passed (pre-validated *.ms.gov)',
      actor: cert.ca,
      at: iso(4200),
      severity: 'info',
    },
    {
      id: `al-${cert.id}-07`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'ca',
      event: 'Signed certificate retrieved',
      actor: 'RetrieveCert Lambda',
      at: iso(5400),
      severity: 'info',
      detail: `Serial ${cert.serial}`,
    },
    {
      id: `al-${cert.id}-08`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'install',
      event: 'Installed on target server',
      actor: 'InstallToServer Lambda',
      at: iso(6700),
      severity: 'info',
      detail: `WinRM → ${cert.domain}`,
    },
    {
      id: `al-${cert.id}-09`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'bind',
      event: 'Site binding updated',
      actor: 'BindSite Lambda',
      at: iso(7100),
      severity: 'info',
    },
    {
      id: `al-${cert.id}-10`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'verify',
      event: 'Verified live TLS handshake',
      actor: 'VerifyTLS Lambda',
      at: iso(7600),
      severity: 'info',
      detail: `Fingerprint match · ${cert.fingerprint.slice(0, 23)}…`,
    },
    {
      id: `al-${cert.id}-11`,
      certId: cert.id,
      requestId: null,
      agency: cert.agency,
      kind: 'deliver',
      event: 'Agency notified · cert live and serving',
      actor: 'DeliverToAgency Lambda',
      at: iso(7900),
      severity: 'info',
    },
  ]
  // Renewal scheduled event a few days later
  events.push({
    id: `al-${cert.id}-12`,
    certId: cert.id,
    requestId: null,
    agency: cert.agency,
    kind: 'renewal',
    event: 'Renewal scheduled',
    actor: 'RenewalScheduler Lambda',
    at: iso(86400 * 1000),
    severity: 'info',
    detail: cert.expiresAt
      ? `Auto-renew fires ${new Date(new Date(cert.expiresAt).getTime() - 30 * 86400000).toISOString().slice(0, 10)} (30 days before expiry)`
      : undefined,
  })
  // Ops event — recent inspection
  events.push({
    id: `al-${cert.id}-13`,
    certId: cert.id,
    requestId: null,
    agency: cert.agency,
    kind: 'admin',
    event: 'Inspected via Console',
    actor: 'its.admin@ms.gov',
    at: new Date(TODAY.getTime() - 4 * 3600 * 1000).toISOString(),
    severity: 'info',
  })
  return events
}

export const SEED_AUDIT_LOG: AuditLogEntry[] = [
  ...SEED_CERTS.flatMap((c) => seedAuditForCert(c)),
  // Exception-related events
  {
    id: 'al-r-001-01',
    certId: null,
    requestId: 'r-001',
    agency: 'DPS',
    kind: 'request',
    event: 'Wildcard CN requested',
    actor: 'net@dps.ms.gov',
    at: isoAgoMs(5 * 3600 * 1000),
    severity: 'info',
    detail: '*.internal.dps.ms.gov',
  },
  {
    id: 'al-r-001-02',
    certId: null,
    requestId: 'r-001',
    agency: 'DPS',
    kind: 'exception',
    event: 'Routed to exception queue · wildcard policy',
    actor: 'CheckPolicy Lambda',
    at: isoAgoMs(5 * 3600 * 1000 - 250),
    severity: 'warn',
    detail: 'WILDCARD_REQUIRES_APPROVAL policy triggered',
  },
  {
    id: 'al-r-002-01',
    certId: null,
    requestId: 'r-002',
    agency: 'DFA',
    kind: 'request',
    event: 'Request received',
    actor: 'it@dfa.ms.gov',
    at: isoAgoMs(8 * 60 * 1000),
    severity: 'info',
  },
  {
    id: 'al-r-002-02',
    certId: null,
    requestId: 'r-002',
    agency: 'DFA',
    kind: 'ca',
    event: 'Domain validation failed · DNS propagation timeout',
    actor: 'GlobalSign',
    at: isoAgoMs(3 * 60 * 1000),
    severity: 'warn',
    detail: 'dns_lookup_failed · TXT _acme-challenge.portal.dfa.ms.gov',
  },
  {
    id: 'al-r-002-03',
    certId: null,
    requestId: 'r-002',
    agency: 'DFA',
    kind: 'renewal',
    event: 'Auto-retry scheduled (attempt 2/5)',
    actor: 'RetryScheduler Lambda',
    at: isoAgoMs(2 * 60 * 1000),
    severity: 'info',
    detail: 'Next retry at +2m 14s',
  },
  // Global ops events
  {
    id: 'al-ops-01',
    certId: null,
    requestId: null,
    agency: null,
    kind: 'admin',
    event: 'CAA reconciliation run · 0 discrepancies',
    actor: 'ReconcileDaily Lambda',
    at: new Date(TODAY.getTime() - 8 * 3600 * 1000).toISOString(),
    severity: 'info',
    detail: '11 certs compared against GlobalSign master list',
  },
  {
    id: 'al-ops-02',
    certId: null,
    requestId: null,
    agency: null,
    kind: 'admin',
    event: 'Bedrock assistant session · 14 messages',
    actor: 'its.admin@ms.gov',
    at: new Date(TODAY.getTime() - 30 * 60 * 1000).toISOString(),
    severity: 'info',
  },
]

export const SEED_POLICIES: PolicySet[] = [
  {
    id: 'pol-standard',
    name: 'Standard Agency',
    tier: 'Standard',
    allowedCas: ['GlobalSign', 'DigiCert'],
    domainPatterns: ['*.ms.gov', '*.k12.ms.us'],
    keyAlgorithm: 'RSA',
    minKeySize: 2048,
    maxValidityDays: 47,
    requiresApproval: false,
    wildcardAllowed: false,
    rateLimitPerDay: 25,
    updatedAt: isoAgo(42),
  },
  {
    id: 'pol-high-sec',
    name: 'High-Security',
    tier: 'High-Security',
    allowedCas: ['GlobalSign'],
    domainPatterns: ['*.dps.ms.gov', '*.courts.ms.gov', '*.medicaid.ms.gov'],
    keyAlgorithm: 'ECDSA',
    minKeySize: 256,
    maxValidityDays: 30,
    requiresApproval: true,
    wildcardAllowed: false,
    rateLimitPerDay: 10,
    updatedAt: isoAgo(17),
  },
  {
    id: 'pol-public',
    name: 'Public-Facing',
    tier: 'Public-Facing',
    allowedCas: ['GlobalSign', 'DigiCert', 'Entrust'],
    domainPatterns: ['*.ms.gov', '*.mdot.ms.gov', '*.mde.k12.ms.us'],
    keyAlgorithm: 'RSA',
    minKeySize: 2048,
    maxValidityDays: 47,
    requiresApproval: false,
    wildcardAllowed: true,
    rateLimitPerDay: 50,
    updatedAt: isoAgo(7),
  },
]

interface TenantSeed {
  code: AgencyCode
  status: Tenant['status']
  policyId: string
  quotaLimit: number
  ytdIssued: number
  onboardedDaysAgo: number
  approverChain: string[]
  ssoGroup: string
}

const TENANT_SEEDS: TenantSeed[] = [
  { code: 'MDA', status: 'Active', policyId: 'pol-standard', quotaLimit: 50, ytdIssued: 34, onboardedDaysAgo: 412, approverChain: ['cio@mda.ms.gov'], ssoGroup: 'AD\\MDA-CertAdmins' },
  { code: 'DFA', status: 'Active', policyId: 'pol-high-sec', quotaLimit: 30, ytdIssued: 22, onboardedDaysAgo: 398, approverChain: ['ciso@dfa.ms.gov', 'cio@dfa.ms.gov'], ssoGroup: 'AD\\DFA-CertAdmins' },
  { code: 'MDOT', status: 'Active', policyId: 'pol-public', quotaLimit: 120, ytdIssued: 87, onboardedDaysAgo: 365, approverChain: ['security@mdot.ms.gov'], ssoGroup: 'AD\\MDOT-PKI' },
  { code: 'ITS', status: 'Active', policyId: 'pol-high-sec', quotaLimit: 200, ytdIssued: 141, onboardedDaysAgo: 510, approverChain: ['its.admin@ms.gov'], ssoGroup: 'AD\\ITS-Platform' },
  { code: 'MDE', status: 'Active', policyId: 'pol-public', quotaLimit: 80, ytdIssued: 48, onboardedDaysAgo: 302, approverChain: ['security@mde.k12.ms.us'], ssoGroup: 'AD\\MDE-CertAdmins' },
  { code: 'MSMD', status: 'Active', policyId: 'pol-high-sec', quotaLimit: 60, ytdIssued: 38, onboardedDaysAgo: 288, approverChain: ['hipaa-officer@medicaid.ms.gov', 'cio@medicaid.ms.gov'], ssoGroup: 'AD\\MSMD-HIPAA' },
  { code: 'DPS', status: 'Active', policyId: 'pol-high-sec', quotaLimit: 40, ytdIssued: 21, onboardedDaysAgo: 256, approverChain: ['cjis-officer@dps.ms.gov'], ssoGroup: 'AD\\DPS-CJIS' },
  { code: 'MDHS', status: 'Active', policyId: 'pol-standard', quotaLimit: 45, ytdIssued: 27, onboardedDaysAgo: 190, approverChain: ['systems@mdhs.ms.gov'], ssoGroup: 'AD\\MDHS-IT' },
  { code: 'AOC', status: 'Active', policyId: 'pol-high-sec', quotaLimit: 35, ytdIssued: 19, onboardedDaysAgo: 143, approverChain: ['it@courts.ms.gov'], ssoGroup: 'AD\\AOC-Clerks' },
  { code: 'MSVB', status: 'Onboarding', policyId: 'pol-standard', quotaLimit: 20, ytdIssued: 4, onboardedDaysAgo: 12, approverChain: ['webmaster@veterans.ms.gov'], ssoGroup: 'AD\\MSVB-Web' },
]

export const SEED_TENANTS: Tenant[] = TENANT_SEEDS.map((t) => {
  const agency = agencyByCode(t.code)
  const policy = SEED_POLICIES.find((p) => p.id === t.policyId)!
  const agencyCerts = SEED_CERTS.filter((c) => c.agency === t.code)
  const active = agencyCerts.filter((c) => c.status === 'ACTIVE' || c.status === 'EXPIRING_SOON').length
  const pending = SEED_REQUESTS.filter(
    (r) =>
      r.agency === t.code &&
      r.status !== 'DELIVERED' &&
      r.status !== 'REJECTED' &&
      r.status !== 'EXCEPTION',
  ).length
  const exceptions = SEED_REQUESTS.filter(
    (r) => r.agency === t.code && r.status === 'EXCEPTION',
  ).length
  // ~$14 per external cert, $6 per internal — rough CA cost proxy
  const externalIssued = Math.round(t.ytdIssued * 0.55)
  const internalIssued = t.ytdIssued - externalIssued
  const ytdCostUsd = externalIssued * 14 + internalIssued * 6
  return {
    code: t.code,
    name: agency.name,
    contactEmail: agency.contactEmail,
    status: t.status,
    tier: policy.tier,
    policyId: t.policyId,
    quotaLimit: t.quotaLimit,
    activeCerts: active,
    pendingCerts: pending,
    exceptions,
    ytdIssued: t.ytdIssued,
    ytdCostUsd,
    onboardedAt: isoAgo(t.onboardedDaysAgo),
    approverChain: t.approverChain,
    ssoGroup: t.ssoGroup,
  }
})

function minsAgo(n: number): string {
  return new Date(TODAY.getTime() - n * 60_000).toISOString()
}

function hoursAgo(n: number): string {
  return new Date(TODAY.getTime() - n * 3_600_000).toISOString()
}

export const SEED_INTEGRATIONS: Integration[] = [
  {
    id: 'servicenow',
    name: 'ServiceNow ITSM',
    vendor: 'ServiceNow',
    category: 'ITSM',
    status: 'connected',
    enabled: true,
    description:
      'Auto-create incident tickets when CertFlow exception queue reaches manual-review state. Resolves ticket on remediation.',
    capabilities: [
      'Incident creation on EXCEPTION',
      'Ticket auto-resolve on success',
      'Bi-directional CMDB sync · cert as CI',
    ],
    iconLetter: 'SN',
    iconTint: '#FFFFFF',
    iconUrl: 'https://www.vectorlogo.zone/logos/servicenow/servicenow-icon.svg',
    configuredAt: isoAgo(58),
    lastSyncAt: minsAgo(4),
    eventsLast24h: 7,
    errorRate: 0,
    config: [
      { key: 'instance', label: 'Instance URL', value: 'https://msitsprod.service-now.com', type: 'url' },
      { key: 'table', label: 'Incident table', value: 'incident', type: 'text' },
      { key: 'assignmentGroup', label: 'Assignment group', value: 'PKI Operations', type: 'text' },
      { key: 'token', label: 'OAuth token', value: '••••••••••••P3kx', type: 'secret' },
      { key: 'severityMap', label: 'Severity mapping', value: 'EXCEPTION → P3', type: 'select', options: ['EXCEPTION → P2', 'EXCEPTION → P3', 'EXCEPTION → P4'] },
    ],
    recent: [
      { at: minsAgo(4), message: 'INC0094821 created · portal.dfa.ms.gov DNS propagation', severity: 'info' },
      { at: minsAgo(31), message: 'INC0094808 resolved · failover-ca succeeded', severity: 'info' },
      { at: hoursAgo(2), message: 'CMDB sync · 142 cert CIs reconciled', severity: 'info' },
    ],
  },
  {
    id: 'splunk',
    name: 'Splunk SIEM',
    vendor: 'Splunk Cloud',
    category: 'SIEM',
    status: 'connected',
    enabled: true,
    description:
      'Forward every audit event to Splunk via HTTP Event Collector for ITS security monitoring and 7-year retention.',
    capabilities: [
      'HEC streaming · ~3KB/event',
      'Index: ms_pki_audit',
      'Real-time alert correlation',
    ],
    iconLetter: 'SP',
    iconTint: '#FFFFFF',
    iconUrl: 'https://www.vectorlogo.zone/logos/splunk/splunk-icon.svg',
    configuredAt: isoAgo(82),
    lastSyncAt: minsAgo(1),
    eventsLast24h: 4781,
    errorRate: 0,
    config: [
      { key: 'hecUrl', label: 'HEC endpoint', value: 'https://splunk.its.ms.gov:8088/services/collector', type: 'url' },
      { key: 'index', label: 'Splunk index', value: 'ms_pki_audit', type: 'text' },
      { key: 'sourcetype', label: 'Sourcetype', value: 'certflow:audit', type: 'text' },
      { key: 'token', label: 'HEC token', value: '••••••••••••8af2', type: 'secret' },
    ],
    recent: [
      { at: minsAgo(1), message: '47 events forwarded (last 60s)', severity: 'info' },
      { at: hoursAgo(6), message: 'Alert: 3+ exceptions same agency · MDE', severity: 'warn' },
    ],
  },
  {
    id: 'entra',
    name: 'Active Directory · Entra ID',
    vendor: 'Microsoft',
    category: 'Identity',
    status: 'connected',
    enabled: true,
    description:
      'Federated SSO via Entra ID → AWS Cognito. Group claims map to CertFlow roles. Group sync every 15 min.',
    capabilities: [
      'SAML 2.0 federation',
      'Group → role mapping',
      'Conditional access enforcement',
    ],
    iconLetter: 'AD',
    iconTint: '#FFFFFF',
    iconUrl: 'https://www.vectorlogo.zone/logos/microsoft/microsoft-icon.svg',
    configuredAt: isoAgo(412),
    lastSyncAt: minsAgo(7),
    eventsLast24h: 19,
    errorRate: 0,
    config: [
      { key: 'tenantId', label: 'Entra tenant', value: 'ms.gov', type: 'text' },
      { key: 'clientId', label: 'Application ID', value: 'a3c1...e7b8', type: 'text' },
      { key: 'syncInterval', label: 'Group sync', value: '15 min', type: 'select', options: ['5 min', '15 min', '30 min', '1 hour'] },
      { key: 'rolePrefix', label: 'Group prefix', value: 'CertFlow-', type: 'text' },
    ],
    recent: [
      { at: minsAgo(7), message: 'Group sync · 41 users across 12 groups', severity: 'info' },
      { at: hoursAgo(4), message: 'New user provisioned · jhicks@dps.ms.gov', severity: 'info' },
    ],
  },
  {
    id: 'acm',
    name: 'AWS Certificate Manager',
    vendor: 'Amazon Web Services',
    category: 'Cloud',
    status: 'connected',
    enabled: true,
    description:
      'Re-import CertFlow-issued certs into ACM for ALBs, CloudFront, API Gateway. Eliminates dual-pane cert ops in AWS.',
    capabilities: [
      'Auto re-import on issue',
      'Cross-account · per-tenant role',
      'Tag propagation · agency / cert-id',
    ],
    iconLetter: 'AC',
    iconTint: '#FFFFFF',
    iconUrl: 'https://www.vectorlogo.zone/logos/amazon_aws/amazon_aws-icon.svg',
    configuredAt: isoAgo(94),
    lastSyncAt: minsAgo(12),
    eventsLast24h: 3,
    errorRate: 0,
    config: [
      { key: 'region', label: 'Default region', value: 'us-east-1', type: 'select', options: ['us-east-1', 'us-east-2', 'us-west-2'] },
      { key: 'roleArn', label: 'Cross-account role', value: 'arn:aws:iam::*:role/CertFlow-Importer', type: 'text' },
      { key: 'tagPolicy', label: 'Tag policy', value: 'agency, cert-id, env', type: 'text' },
    ],
    recent: [
      { at: minsAgo(12), message: 'its.ms.gov re-imported to us-east-1 · arn:...:cert/9a2c', severity: 'info' },
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    vendor: 'Slack',
    category: 'Notifications',
    status: 'available',
    enabled: false,
    description:
      'Per-agency Slack channels receive request status, exceptions, and renewal reminders. Configurable severity filters.',
    capabilities: [
      'Per-agency channel routing',
      'Threaded incident updates',
      '/certflow slash command',
    ],
    iconLetter: 'SL',
    iconTint: '#FFFFFF',
    iconUrl: 'https://www.vectorlogo.zone/logos/slack/slack-icon.svg',
    configuredAt: null,
    lastSyncAt: null,
    eventsLast24h: 0,
    errorRate: 0,
    config: [
      { key: 'workspace', label: 'Workspace', value: 'msstate.slack.com', type: 'text' },
      { key: 'defaultChannel', label: 'Default channel', value: '#certflow-alerts', type: 'text' },
      { key: 'severity', label: 'Min severity', value: 'warn', type: 'select', options: ['info', 'warn', 'error'] },
    ],
    recent: [],
  },
  {
    id: 'pagerduty',
    name: 'PagerDuty',
    vendor: 'PagerDuty',
    category: 'Notifications',
    status: 'degraded',
    enabled: true,
    description:
      'Page the on-call ITS engineer for unresolved exceptions older than the SLA threshold (default 30 min).',
    capabilities: [
      'On-call rotation aware',
      'Escalation policy enforcement',
      'Auto-resolve on remediation',
    ],
    iconLetter: 'PD',
    iconTint: '#FFFFFF',
    iconUrl: 'https://www.vectorlogo.zone/logos/pagerduty/pagerduty-icon.svg',
    configuredAt: isoAgo(76),
    lastSyncAt: hoursAgo(3),
    eventsLast24h: 1,
    errorRate: 0.04,
    config: [
      { key: 'serviceKey', label: 'Service key', value: '••••••••••••6dd2', type: 'secret' },
      { key: 'urgency', label: 'Urgency', value: 'high', type: 'select', options: ['high', 'low'] },
      { key: 'slaMins', label: 'SLA threshold', value: '30', type: 'text' },
    ],
    recent: [
      { at: hoursAgo(3), message: 'Webhook latency spike · 1 retry succeeded', severity: 'warn' },
    ],
  },
  {
    id: 'sentinel',
    name: 'Microsoft Sentinel',
    vendor: 'Microsoft',
    category: 'SIEM',
    status: 'available',
    enabled: false,
    description:
      'Alternative SIEM destination for agencies already standardized on Sentinel. Mutually exclusive with Splunk forwarding.',
    capabilities: [
      'Log Analytics workspace ingest',
      'Custom KQL detection rules',
      'Workbook templates available',
    ],
    iconLetter: 'MS',
    iconTint: '#FFFFFF',
    iconUrl: 'https://www.vectorlogo.zone/logos/microsoft_azure/microsoft_azure-icon.svg',
    configuredAt: null,
    lastSyncAt: null,
    eventsLast24h: 0,
    errorRate: 0,
    config: [
      { key: 'workspaceId', label: 'Workspace ID', value: '', type: 'text' },
      { key: 'sharedKey', label: 'Shared key', value: '', type: 'secret' },
      { key: 'logType', label: 'Log type', value: 'CertFlowAudit_CL', type: 'text' },
    ],
    recent: [],
  },
]

const MONTH_LABELS = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr']
// Realistic issuance curve: dipping in summer (PTO), spiking in fall (back-to-school MDE),
// steady through winter, ramping into the 47-day era starting Q1 2026
const MONTH_ISSUED = [38, 31, 27, 33, 52, 61, 49, 44, 67, 71, 78, 82]
const MONTH_FAILED = [3, 2, 1, 2, 4, 5, 3, 2, 4, 3, 2, 2]

export const SEED_MONTHLY_ISSUANCE: MonthlyIssuance[] = MONTH_LABELS.map(
  (m, i) => ({
    month: m,
    issued: MONTH_ISSUED[i],
    failed: MONTH_FAILED[i],
    // ~$10 blended cost per cert
    costUsd: MONTH_ISSUED[i] * 10 + MONTH_FAILED[i] * 4,
  }),
)

export const SEED_AGENCY_ISSUANCE: AgencyIssuance[] = SEED_TENANTS.map((t) => ({
  code: t.code,
  name: t.name,
  issued: t.ytdIssued,
  costUsd: t.ytdCostUsd,
  // Higher tiers tend toward higher SLA because they have stricter automation paths
  slaPct: t.tier === 'High-Security' ? 99.4 + Math.random() * 0.4 : 99.7 + Math.random() * 0.25,
})).sort((a, b) => b.issued - a.issued)

export const SEED_SLA_STEPS: SlaBreakdown[] = [
  { step: 'POLICY_CHECK', p50Ms: 220, p95Ms: 450, successRate: 0.998 },
  { step: 'CAA_PRECHECK', p50Ms: 180, p95Ms: 380, successRate: 0.985 },
  { step: 'CSR_GENERATED', p50Ms: 450, p95Ms: 720, successRate: 1.0 },
  { step: 'CA_SUBMITTED', p50Ms: 850, p95Ms: 1900, successRate: 0.997 },
  { step: 'CA_ISSUED', p50Ms: 6200, p95Ms: 14000, successRate: 0.991 },
  { step: 'INSTALLED', p50Ms: 900, p95Ms: 2400, successRate: 0.994 },
  { step: 'BINDING_UPDATED', p50Ms: 350, p95Ms: 800, successRate: 0.999 },
  { step: 'VERIFIED_LIVE', p50Ms: 1200, p95Ms: 3100, successRate: 0.996 },
  { step: 'DELIVERED', p50Ms: 300, p95Ms: 600, successRate: 1.0 },
]

export const SEED_ATTESTATIONS: AttestationPack[] = [
  {
    id: 'soc2',
    framework: 'SOC 2 Type II',
    scope: 'CertFlow platform · 12-month observation window',
    status: 'current',
    controlsCovered: 64,
    totalControls: 64,
    lastGeneratedAt: isoAgo(11),
    nextDueAt: addDays(TODAY, 79),
    evidenceItems: 1240,
    auditor: 'Schellman & Co.',
  },
  {
    id: 'fisma',
    framework: 'FISMA Moderate',
    scope: 'NIST 800-53 rev 5 · low-impact baseline',
    status: 'in-progress',
    controlsCovered: 142,
    totalControls: 156,
    lastGeneratedAt: isoAgo(34),
    nextDueAt: addDays(TODAY, 22),
    evidenceItems: 2870,
    auditor: 'MS State Auditor',
  },
  {
    id: 'hipaa',
    framework: 'HIPAA Security Rule',
    scope: 'MSMD certs only · §164.312 technical safeguards',
    status: 'current',
    controlsCovered: 18,
    totalControls: 18,
    lastGeneratedAt: isoAgo(41),
    nextDueAt: addDays(TODAY, 144),
    evidenceItems: 312,
    auditor: 'MS Division of Medicaid · IT Compliance',
  },
  {
    id: 'cjis',
    framework: 'CJIS Security Policy v5.9',
    scope: 'DPS certs · law enforcement systems',
    status: 'overdue',
    controlsCovered: 51,
    totalControls: 67,
    lastGeneratedAt: isoAgo(98),
    nextDueAt: addDays(TODAY, -8),
    evidenceItems: 540,
    auditor: 'FBI CJIS APB',
  },
  {
    id: 'cis',
    framework: 'CIS Critical Security Controls v8',
    scope: 'MS Enterprise Security Policy alignment · all tenants',
    status: 'current',
    controlsCovered: 153,
    totalControls: 153,
    lastGeneratedAt: isoAgo(22),
    nextDueAt: addDays(TODAY, 67),
    evidenceItems: 894,
    auditor: 'MS ITS Enterprise Security Council',
  },
]

export const SEED_SCHEDULED_REPORTS: ScheduledReport[] = [
  {
    id: 'r-exec',
    name: 'Executive · weekly digest',
    cadence: 'Every Monday 7:00 CT',
    recipients: ['cio@its.ms.gov', 'leadership@its.ms.gov'],
    format: 'PDF',
    nextRunAt: addDays(TODAY, 3),
    lastRunAt: isoAgo(4),
    enabled: true,
  },
  {
    id: 'r-chargeback',
    name: 'MAGIC chargeback · monthly',
    cadence: '1st of each month, 02:00 CT',
    recipients: ['accounting@its.ms.gov', 'magic-import@dfa.ms.gov'],
    format: 'CSV',
    nextRunAt: addDays(TODAY, 11),
    lastRunAt: isoAgo(20),
    enabled: true,
  },
  {
    id: 'r-audit',
    name: 'Audit log · S3 Object Lock export',
    cadence: 'Daily 00:30 CT',
    recipients: ['s3://ms-its-audit-archive/certflow/'],
    format: 'NDJSON',
    nextRunAt: addDays(TODAY, 1),
    lastRunAt: isoAgo(0),
    enabled: true,
  },
  {
    id: 'r-quota',
    name: 'Quota saturation · agency CIOs',
    cadence: 'Friday 16:00 CT (only if any agency >80%)',
    recipients: ['agency-cios@ms.gov'],
    format: 'PDF',
    nextRunAt: addDays(TODAY, 0),
    lastRunAt: isoAgo(7),
    enabled: false,
  },
]
