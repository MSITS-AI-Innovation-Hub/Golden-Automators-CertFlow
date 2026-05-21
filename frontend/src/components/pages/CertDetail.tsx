import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Download,
  RefreshCw,
  Copy,
  FileKey,
  FileText,
  FileCheck,
  CircleAlert,
  LayoutDashboard,
  ListOrdered,
  ShieldCheck,
  ShieldAlert,
  Timer,
  Activity,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'
import { StatusBadge } from '../ui/StatusBadge'
import { Skeleton } from '../ui/Skeleton'
import { Tabs } from '../ui/Tabs'
import {
  getCertificate,
  getDemoAutoRenewAt,
  getPolicyEvaluation,
  renewCertificate,
  revokeCertificate,
} from '../../mocks/api'
import { agencyByCode, daysLeft } from '../../mocks/seed'
import { usePageContext } from '../../hooks/usePageContext'
import type { PipelineStep, TimelineKind } from '../../types'
import { cn } from '../../lib/cn'
import { AutomationTimeline } from '../AutomationTimeline'
import { CertLogsView } from '../CertLogsView'
import { RevokeDialog } from '../RevokeDialog'

const KIND_LABEL: Record<TimelineKind, string> = {
  REQUEST_SUBMITTED: 'Request received',
  AUTO_RENEWAL_TRIGGERED: 'Auto-renewal triggered',
  POLICY_CHECK: 'Policy & allowlist check',
  CAA_PRECHECK: 'CAA pre-check',
  CSR_GENERATED: 'CSR + keypair generated',
  CA_SUBMITTED: 'Submitted to CA',
  CA_VALIDATING: 'Domain validation',
  CA_ISSUED: 'Signed certificate retrieved',
  PFX_BUNDLED: 'PFX bundled',
  INSTALLED: 'Installed on target server',
  BINDING_UPDATED: 'Site binding updated',
  VERIFIED_LIVE: 'Verified live TLS handshake',
  FORTIMANAGER_SYNCED: 'FortiManager synced',
  DELIVERED: 'Agency notified · cert live',
  RENEWAL_SCHEDULED: 'Renewal scheduled',
  RENEWED: 'Renewed',
  REVOKED: 'Revoked',
  EXCEPTION: 'Routed to exception queue',
}

export function CertDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'overview' | 'logs' | 'policy'>('overview')
  const [showRevoke, setShowRevoke] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['cert', id],
    queryFn: () => getCertificate(id!),
    enabled: !!id,
  })

  usePageContext({
    page: 'CertDetail',
    certId: id,
    domain: data?.cert.domain,
    agency: data?.cert.agency,
  })

  const renewMutation = useMutation({
    mutationFn: (certId: string) => renewCertificate(certId),
    onSuccess: (req) => {
      if (!req) return
      queryClient.invalidateQueries({ queryKey: ['certs'] })
      queryClient.invalidateQueries({ queryKey: ['summary'] })
      toast.success('Renewal initiated', {
        description: 'Watch the pipeline pick up with existing metadata.',
      })
      navigate(`/request/confirmation/${req.trackingId}`)
    },
  })

  const revokeMutation = useMutation({
    mutationFn: ({
      certId,
      reason,
      detail,
    }: {
      certId: string
      reason: string
      detail: string
    }) => revokeCertificate(certId, reason, detail),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['certs'] })
      queryClient.invalidateQueries({ queryKey: ['cert', id] })
      toast.success('Certificate revoked', {
        description: 'Status flipped to REVOKED. Event logged.',
      })
      setShowRevoke(false)
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40" />
        <Skeleton className="h-60" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="py-24 text-center">
        <CircleAlert size={24} className="text-text-muted mx-auto mb-3" />
        <div className="text-sm text-text-muted">Certificate not found.</div>
        <Link
          to="/"
          className="text-accent text-sm hover:underline mt-2 inline-block"
        >
          Back to dashboard
        </Link>
      </div>
    )
  }

  const { cert, timeline } = data
  const dl = daysLeft(cert.expiresAt)
  const agency = agencyByCode(cert.agency)
  const autoRenewAt = getDemoAutoRenewAt(cert)
  const autoRenewDays = autoRenewAt
    ? Math.max(
        0,
        Math.floor(
          (new Date(autoRenewAt).getTime() - Date.now()) / 86400000,
        ),
      )
    : null
  const policy = getPolicyEvaluation(cert.domain, cert.agency)

  const copy = (label: string, value: string) => {
    navigator.clipboard.writeText(value)
    toast.success(`${label} copied`)
  }

  return (
    <div className="space-y-5">
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text mb-3"
        >
          <ArrowLeft size={12} /> Back
        </button>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <StatusBadge status={cert.status} />
              <span className="text-[10px] font-mono text-text-dim">
                {cert.id.toUpperCase()}
              </span>
              {autoRenewDays !== null && cert.status !== 'REVOKED' && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-accent bg-accent/10 border border-accent/40 rounded px-1.5 py-0.5">
                  <Timer size={10} />
                  Auto-renew in {autoRenewDays}d
                </span>
              )}
            </div>
            <h1 className="text-2xl font-semibold font-mono text-text tracking-tight break-all">
              {cert.domain}
            </h1>
            <div className="text-sm text-text-muted mt-1">
              {agency.name} · {cert.ca}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {cert.status !== 'REVOKED' && (
              <Button
                variant="danger"
                size="md"
                onClick={() => setShowRevoke(true)}
                className="gap-1.5"
              >
                <ShieldAlert size={14} />
                Revoke
              </Button>
            )}
            <Button
              variant="secondary"
              size="md"
              onClick={() => renewMutation.mutate(cert.id)}
              disabled={renewMutation.isPending || cert.status === 'REVOKED'}
              className="gap-1.5"
              data-autopilot="renew-now"
            >
              <RefreshCw size={14} />
              Renew now
            </Button>
            <Button size="md">
              <Download size={14} />
              Download PFX
            </Button>
          </div>
        </div>
      </div>

      {cert.status === 'EXPIRED' && (
        <Card className="border-status-danger/40 bg-status-danger/5">
          <div className="p-4 flex items-center gap-3">
            <CircleAlert size={18} className="text-status-danger shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-status-danger">
                This certificate expired {Math.abs(dl ?? 0)} day
                {Math.abs(dl ?? 0) !== 1 ? 's' : ''} ago
              </div>
              <div className="text-xs text-text-muted mt-0.5">
                Services relying on this domain may be presenting browser
                warnings. Initiate a renewal immediately.
              </div>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => renewMutation.mutate(cert.id)}
              disabled={renewMutation.isPending}
            >
              Renew now
            </Button>
          </div>
        </Card>
      )}

      {cert.status === 'REVOKED' && (
        <Card className="border-status-danger/40 bg-status-danger/5">
          <div className="p-4 flex items-center gap-3">
            <ShieldAlert size={18} className="text-status-danger shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-status-danger">
                Certificate revoked
              </div>
              <div className="text-xs text-text-muted mt-0.5">
                Services using this cert will present browser warnings.
                Issue a new cert via New Request.
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <Tabs
          className="px-5 pt-1"
          active={tab}
          onChange={(id) => setTab(id as 'overview' | 'logs' | 'policy')}
          items={[
            { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={14} /> },
            { id: 'logs', label: 'Logs', icon: <ListOrdered size={14} /> },
            { id: 'policy', label: 'Policy', icon: <ShieldCheck size={14} /> },
          ]}
        />

        {tab === 'overview' && (
          <div className="p-5 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-2 shadow-none border-border">
                <CardHeader>
                  <CardTitle>Certificate metadata</CardTitle>
                  <span className="text-[10px] font-mono text-text-dim uppercase tracking-wider">
                    x509
                  </span>
                </CardHeader>
                <CardBody className="space-y-0">
                  <Field label="Common Name" value={cert.domain} mono onCopy={copy} />
                  <Field
                    label="Subject Alternative Names"
                    value={cert.san.length ? cert.san.join(', ') : '—'}
                    mono={cert.san.length > 0}
                  />
                  <Field label="Issuer" value={cert.issuer} mono />
                  <Field label="Serial Number" value={cert.serial} mono onCopy={copy} />
                  <Field label="SHA-1 Fingerprint" value={cert.fingerprint} mono onCopy={copy} />
                  <Field
                    label="Key Algorithm"
                    value={`${cert.keyAlgorithm} · ${cert.keySize} bit`}
                    mono
                  />
                  <Field
                    label="Issued At"
                    value={cert.issuedAt ? cert.issuedAt.slice(0, 10) : '—'}
                    mono
                  />
                  <Field
                    label="Expires At"
                    value={cert.expiresAt ? cert.expiresAt.slice(0, 10) : '—'}
                    mono
                    trailing={
                      dl !== null && (
                        <span
                          className={cn(
                            'text-xs font-mono tabular-nums',
                            dl < 0
                              ? 'text-status-danger'
                              : dl <= 30
                                ? 'text-status-warn'
                                : 'text-text-muted',
                          )}
                        >
                          ({dl} days)
                        </span>
                      )
                    }
                  />
                  <Field
                    label="Auto-renewal"
                    value={autoRenewAt ? autoRenewAt.slice(0, 10) : '—'}
                    mono
                    trailing={
                      autoRenewDays !== null && (
                        <span className="text-xs font-mono text-accent">
                          ({autoRenewDays} days)
                        </span>
                      )
                    }
                  />
                  <Field
                    label="Certificate Type"
                    value={cert.type}
                    trailing={
                      <span className="text-[10px] text-text-dim">
                        {cert.type === 'Internal'
                          ? 'Non-public-facing'
                          : 'Public-facing (reverse proxy)'}
                      </span>
                    }
                    last
                  />
                </CardBody>
              </Card>

              <div className="space-y-4">
                <Card className="shadow-none">
                  <CardHeader>
                    <CardTitle>Downloads</CardTitle>
                  </CardHeader>
                  <CardBody className="space-y-1.5">
                    <DownloadRow icon={FileText} label="CSR" ext=".csr" />
                    <DownloadRow icon={FileCheck} label="Signed Certificate" ext=".cer" />
                    <DownloadRow icon={FileKey} label="Bundled PFX" ext=".pfx" primary />
                  </CardBody>
                </Card>

                <Card className="shadow-none">
                  <CardHeader>
                    <CardTitle>Secrets</CardTitle>
                  </CardHeader>
                  <CardBody className="space-y-2.5">
                    <div>
                      <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1">
                        PFX Password
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 font-mono text-xs text-text bg-bg border border-border rounded px-2 py-1.5 truncate">
                          ••••••••••••••••
                        </code>
                        <Button variant="icon" title="Reveal">
                          <Copy size={13} />
                        </Button>
                      </div>
                      <div className="text-[10px] text-text-dim mt-1.5 font-mono">
                        Stored in AWS Secrets Manager
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </div>
            </div>

            <Card className="shadow-none">
              <CardHeader>
                <CardTitle>Lifecycle timeline</CardTitle>
                <span className="text-[10px] font-mono text-text-dim">
                  {timeline.length} events · summary
                </span>
              </CardHeader>
              <CardBody>
                {timeline.length === 0 ? (
                  <div className="text-sm text-text-muted text-center py-8">
                    No events recorded yet.
                  </div>
                ) : (
                  <AutomationTimeline
                    steps={timeline.map<PipelineStep>((e) => ({
                      kind: e.kind,
                      label: KIND_LABEL[e.kind],
                      actor: e.actor,
                      at: e.at,
                      status: 'done',
                      note: e.note,
                    }))}
                  />
                )}
              </CardBody>
            </Card>
          </div>
        )}

        {tab === 'logs' && (
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-sm font-semibold text-text">
                  Audit log for {cert.domain}
                </div>
                <div className="text-xs text-text-muted mt-0.5">
                  Every CertFlow action involving this certificate · append-only ·
                  exportable
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-text-dim">
                <Activity size={11} className="text-accent" />
                S3 Object Lock · 7y retention
              </div>
            </div>
            <CertLogsView certId={cert.id} maxHeight="480px" />
          </div>
        )}

        {tab === 'policy' && (
          <div className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="shadow-none">
                <CardHeader>
                  <CardTitle>Allowlist match</CardTitle>
                </CardHeader>
                <CardBody className="space-y-3">
                  <div>
                    <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1">
                      Pattern matched
                    </div>
                    <code className="block font-mono text-xs text-accent bg-bg-subtle border border-border rounded px-2 py-1.5 break-all">
                      {policy.matchedAllowlist}
                    </code>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1">
                      CAA record observed
                    </div>
                    <code className="block font-mono text-xs text-text bg-bg-subtle border border-border rounded px-2 py-1.5">
                      {policy.caaRecord}
                    </code>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1">
                      Wildcards allowed for this agency
                    </div>
                    <div className="text-sm font-mono text-text">
                      {policy.wildcardAllowed ? 'yes' : 'no (GRC review required)'}
                    </div>
                  </div>
                </CardBody>
              </Card>

              <Card className="shadow-none">
                <CardHeader>
                  <CardTitle>Quotas & rate limits</CardTitle>
                </CardHeader>
                <CardBody className="space-y-4">
                  <QuotaBar
                    label={`Agency monthly quota (${cert.agency})`}
                    used={policy.agencyQuotaUsed}
                    limit={policy.agencyQuotaLimit}
                  />
                  <QuotaBar
                    label="Per-agency rate limit (today)"
                    used={policy.rateLimitUsed}
                    limit={policy.rateLimitLimit}
                  />
                  <div className="text-[10px] font-mono text-text-dim">
                    Evaluated {policy.evaluatedAt.slice(11, 19)} UTC
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>
        )}
      </Card>

      {showRevoke && (
        <RevokeDialog
          cert={cert}
          busy={revokeMutation.isPending}
          onCancel={() => setShowRevoke(false)}
          onConfirm={(reason, detail) =>
            revokeMutation.mutate({ certId: cert.id, reason, detail })
          }
        />
      )}
    </div>
  )
}

function Field({
  label,
  value,
  mono,
  onCopy,
  trailing,
  last,
}: {
  label: string
  value: string
  mono?: boolean
  onCopy?: (label: string, value: string) => void
  trailing?: React.ReactNode
  last?: boolean
}) {
  return (
    <div
      className={cn(
        'py-2.5 grid grid-cols-[200px_1fr] gap-4 items-center',
        !last && 'border-b border-border',
      )}
    >
      <div className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
        {label}
      </div>
      <div className="flex items-center gap-2 min-w-0">
        <div
          className={cn(
            'flex-1 min-w-0 truncate',
            mono ? 'font-mono text-xs text-text' : 'text-sm text-text',
          )}
        >
          {value}
        </div>
        {trailing}
        {onCopy && (
          <button
            onClick={() => onCopy(label, value)}
            className="p-1 text-text-dim hover:text-accent rounded shrink-0"
            title="Copy"
          >
            <Copy size={12} />
          </button>
        )}
      </div>
    </div>
  )
}

function QuotaBar({
  label,
  used,
  limit,
}: {
  label: string
  used: number
  limit: number
}) {
  const pct = Math.min(100, (used / limit) * 100)
  const color =
    pct > 90
      ? 'bg-status-danger'
      : pct > 70
        ? 'bg-status-warn'
        : 'bg-status-active'
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] text-text-muted mb-1">
        <span>{label}</span>
        <span className="font-mono">
          {used} / {limit}
        </span>
      </div>
      <div className="h-1.5 bg-bg-subtle rounded overflow-hidden">
        <div
          className={cn('h-full rounded transition-all', color)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function DownloadRow({
  icon: Icon,
  label,
  ext,
  primary,
}: {
  icon: typeof FileText
  label: string
  ext: string
  primary?: boolean
}) {
  return (
    <button
      className={cn(
        'w-full flex items-center gap-3 px-3 py-2.5 rounded border transition-colors',
        primary
          ? 'bg-accent/10 border-accent/40 text-accent hover:bg-accent/20'
          : 'bg-bg border-border hover:border-accent/50 text-text',
      )}
    >
      <Icon size={15} />
      <div className="flex-1 text-left">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-[10px] font-mono text-text-dim">{ext}</div>
      </div>
      <Download size={14} />
    </button>
  )
}
