export type CertStatus =
  | 'ACTIVE'
  | 'EXPIRING_SOON'
  | 'EXPIRED'
  | 'PENDING_CA'
  | 'REVOKED'

export type AgencyCode =
  | 'MDA'
  | 'DFA'
  | 'MDOT'
  | 'ITS'
  | 'MDE'
  | 'MSMD'
  | 'DPS'
  | 'MDHS'
  | 'AOC'
  | 'MSVB'

export type ServerType = 'IIS' | 'Apache' | 'Nginx' | 'F5' | 'Other'
export type CertType = 'External' | 'Internal'

export interface Agency {
  code: AgencyCode
  name: string
  contactEmail: string
}

export interface Certificate {
  id: string
  domain: string
  san: string[]
  agency: AgencyCode
  ca: string
  type: CertType
  issuedAt: string | null
  expiresAt: string | null
  status: CertStatus
  serial: string
  fingerprint: string
  issuer: string
  keyAlgorithm: string
  keySize: number
}

export type TimelineKind =
  | 'REQUEST_SUBMITTED'
  | 'AUTO_RENEWAL_TRIGGERED'
  | 'POLICY_CHECK'
  | 'CAA_PRECHECK'
  | 'CSR_GENERATED'
  | 'CA_SUBMITTED'
  | 'CA_VALIDATING'
  | 'CA_ISSUED'
  | 'PFX_BUNDLED'
  | 'INSTALLED'
  | 'BINDING_UPDATED'
  | 'VERIFIED_LIVE'
  | 'FORTIMANAGER_SYNCED'
  | 'DELIVERED'
  | 'RENEWAL_SCHEDULED'
  | 'RENEWED'
  | 'REVOKED'
  | 'EXCEPTION'

export interface TimelineEvent {
  id: string
  certId: string
  kind: TimelineKind
  at: string
  actor: string
  note?: string
}

export type RequestStatus =
  | 'SUBMITTED'
  | 'POLICY_CHECK'
  | 'CSR_GENERATED'
  | 'CA_SUBMITTED'
  | 'CA_VALIDATING'
  | 'CA_ISSUED'
  | 'BUNDLING'
  | 'INSTALLING'
  | 'BINDING'
  | 'SYNCING'
  | 'DELIVERED'
  | 'EXCEPTION'
  | 'REJECTED'

export type ExceptionCode =
  | 'POLICY_WILDCARD'
  | 'DNS_PROPAGATION'
  | 'CAA_MISMATCH'
  | 'DUPLICATE_COOLDOWN'
  | 'CA_AUTH'
  | 'RATE_LIMITED'
  | 'CA_TIMEOUT'
  | 'QUOTA_EXCEEDED'

export type FallbackAction =
  | 'retry-now'
  | 'approve-override'
  | 'failover-ca'
  | 'extend-timeout'
  | 'reject'
  | 'auto-retrying'

export interface RetryState {
  attempt: number
  maxAttempts: number
  nextRetryAt: string | null
  lastError: string
}

export interface CertRequest {
  id: string
  trackingId: string
  domain: string
  agency: AgencyCode
  serverType: ServerType
  certType: CertType
  contactEmail: string
  justification: string
  status: RequestStatus
  createdAt: string
  csrUrl?: string
  targets?: string[]
  renewalOf?: string
  initiatedBy?: 'user' | 'scheduler' | 'admin'
  exceptionCode?: ExceptionCode
  exceptionReason?: string
  exceptionRemediation?: string
  exceptionDetail?: string
  failoverCa?: string
  allowedFallbacks?: FallbackAction[]
  retry?: RetryState
  ca?: string
}

export type AuditKind =
  | 'request'
  | 'policy'
  | 'ca'
  | 'install'
  | 'bind'
  | 'verify'
  | 'deliver'
  | 'renewal'
  | 'revocation'
  | 'admin'
  | 'exception'

export interface AuditLogEntry {
  id: string
  certId: string | null
  requestId: string | null
  agency: AgencyCode | null
  kind: AuditKind
  event: string
  actor: string
  at: string
  payloadHash?: string
  severity?: 'info' | 'warn' | 'error'
  detail?: string
}

export interface PolicyEvaluation {
  domain: string
  matchedAllowlist: string
  caaRecord: string
  agencyQuotaUsed: number
  agencyQuotaLimit: number
  rateLimitUsed: number
  rateLimitLimit: number
  wildcardAllowed: boolean
  evaluatedAt: string
}

export type StepStatus = 'done' | 'active' | 'pending' | 'failed'

export interface PipelineStep {
  kind: TimelineKind
  label: string
  actor: string
  at: string | null
  status: StepStatus
  note?: string
  durationMs?: number
}

export interface AssistantMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  streaming?: boolean
}

export interface PageContext {
  page: string
  certId?: string
  domain?: string
  agency?: AgencyCode
}

export type TenantTier = 'Standard' | 'High-Security' | 'Public-Facing'
export type TenantStatus = 'Active' | 'Onboarding' | 'Suspended'

export interface PolicySet {
  id: string
  name: string
  tier: TenantTier
  allowedCas: string[]
  domainPatterns: string[]
  keyAlgorithm: string
  minKeySize: number
  maxValidityDays: number
  requiresApproval: boolean
  wildcardAllowed: boolean
  rateLimitPerDay: number
  updatedAt: string
}

export interface Tenant {
  code: AgencyCode
  name: string
  contactEmail: string
  status: TenantStatus
  tier: TenantTier
  policyId: string
  quotaLimit: number
  activeCerts: number
  pendingCerts: number
  exceptions: number
  ytdIssued: number
  ytdCostUsd: number
  onboardedAt: string
  approverChain: string[]
  ssoGroup: string
}

export type IntegrationCategory =
  | 'ITSM'
  | 'SIEM'
  | 'Identity'
  | 'Notifications'
  | 'Network'
  | 'Cloud'
  | 'Endpoint'

export type IntegrationStatus = 'connected' | 'degraded' | 'available' | 'error'

export interface IntegrationConfigField {
  key: string
  label: string
  value: string
  type: 'text' | 'secret' | 'url' | 'select'
  options?: string[]
}

export interface IntegrationActivity {
  at: string
  message: string
  severity: 'info' | 'warn' | 'error'
}

export interface Integration {
  id: string
  name: string
  vendor: string
  category: IntegrationCategory
  status: IntegrationStatus
  enabled: boolean
  description: string
  capabilities: string[]
  iconLetter: string
  iconTint: string
  iconUrl?: string
  configuredAt: string | null
  lastSyncAt: string | null
  eventsLast24h: number
  errorRate: number
  config: IntegrationConfigField[]
  recent: IntegrationActivity[]
}

export interface MonthlyIssuance {
  month: string
  issued: number
  failed: number
  costUsd: number
}

export interface AgencyIssuance {
  code: AgencyCode
  name: string
  issued: number
  costUsd: number
  slaPct: number
}

export interface SlaBreakdown {
  step: string
  p50Ms: number
  p95Ms: number
  successRate: number
}

export type AttestationStatus = 'current' | 'in-progress' | 'overdue'

export interface AttestationPack {
  id: string
  framework: string
  scope: string
  status: AttestationStatus
  controlsCovered: number
  totalControls: number
  lastGeneratedAt: string | null
  nextDueAt: string
  evidenceItems: number
  auditor: string
}

export interface ScheduledReport {
  id: string
  name: string
  cadence: string
  recipients: string[]
  format: 'PDF' | 'CSV' | 'NDJSON'
  nextRunAt: string
  lastRunAt: string | null
  enabled: boolean
}

export interface ReportSummary {
  ytdIssued: number
  ytdCostUsd: number
  automationRatePct: number
  slaPct: number
  exceptionsResolvedPct: number
  medianResolutionMin: number
  monthly: MonthlyIssuance[]
  byAgency: AgencyIssuance[]
  slaSteps: SlaBreakdown[]
  attestations: AttestationPack[]
  scheduled: ScheduledReport[]
}
