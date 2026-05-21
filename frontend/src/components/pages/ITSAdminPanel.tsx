import { useEffect, useState } from 'react'
// countdown hook state imported via useState above
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Pause,
  Play,
  AlertTriangle,
  ShieldCheck,
  Activity,
  RotateCw,
  GitBranch,
  Clock,
  Timer,
} from 'lucide-react'
import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import {
  approveOverride,
  extendTimeout,
  failoverToCa,
  getAutomationState,
  getRequestTimeline,
  listRequests,
  rejectException,
  retryExceptionNow,
  setAutomationEnabled,
  subscribeTimeline,
} from '../../mocks/api'
import { agencyByCode } from '../../mocks/seed'
import { usePageContext } from '../../hooks/usePageContext'
import type {
  CertRequest,
  ExceptionCode,
  FallbackAction,
  PipelineStep,
} from '../../types'
import { cn } from '../../lib/cn'
import { AutomationTimeline } from '../AutomationTimeline'

const CODE_LABEL: Record<ExceptionCode, string> = {
  POLICY_WILDCARD: 'Policy · Wildcard',
  DNS_PROPAGATION: 'DNS · Propagation',
  CAA_MISMATCH: 'CAA · Mismatch',
  DUPLICATE_COOLDOWN: 'Rate · Duplicate',
  CA_AUTH: 'CA · Auth',
  RATE_LIMITED: 'CA · Rate-limited',
  CA_TIMEOUT: 'CA · Timeout',
  QUOTA_EXCEEDED: 'Quota',
}

export function ITSAdminPanel() {
  usePageContext({ page: 'ITSAdminPanel' })
  const [selected, setSelected] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const { data: requests, isLoading } = useQuery({
    queryKey: ['requests'],
    queryFn: listRequests,
    refetchInterval: 2000,
  })

  const [automation, setAutomation] = useState(() => getAutomationState())

  const exceptions = (requests ?? []).filter((r) => r.status === 'EXCEPTION')
  const active = exceptions.find((r) => r.id === selected) ?? null

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['requests'] })
    queryClient.invalidateQueries({ queryKey: ['summary'] })
  }

  const approve = useMutation({
    mutationFn: async (req: CertRequest) => {
      await approveOverride(req.id)
      return req.trackingId
    },
    onSuccess: (trackingId) => {
      invalidateAll()
      toast.success('Override approved', {
        description: 'Watch the pipeline pick up from the failed step.',
      })
      setSelected(null)
      navigate(`/request/confirmation/${trackingId}`)
    },
  })

  const reject = useMutation({
    mutationFn: rejectException,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] })
      toast.message('Request rejected')
      setSelected(null)
    },
  })

  const retryNow = useMutation({
    mutationFn: async (req: CertRequest) => {
      await retryExceptionNow(req.id)
      return req.trackingId
    },
    onSuccess: (trackingId) => {
      invalidateAll()
      toast.success('Retry initiated', {
        description: 'Pipeline resumed from the failed step.',
      })
      setSelected(null)
      navigate(`/request/confirmation/${trackingId}`)
    },
  })

  const failover = useMutation({
    mutationFn: async ({
      req,
      ca,
    }: {
      req: CertRequest
      ca: string
    }) => {
      await failoverToCa(req.id, ca)
      return { trackingId: req.trackingId, ca }
    },
    onSuccess: ({ trackingId, ca }) => {
      invalidateAll()
      toast.success(`Failed over to ${ca}`, {
        description: 'Request resubmitted to the fallback CA.',
      })
      setSelected(null)
      navigate(`/request/confirmation/${trackingId}`)
    },
  })

  const extend = useMutation({
    mutationFn: extendTimeout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] })
      toast.message('Timeout extended to 10 minutes')
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-accent/40 bg-accent/5 text-accent">
              ITS Admin
            </span>
            <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-status-active/40 bg-status-active/10 text-status-active">
              {exceptions.length === 0
                ? 'Queue Empty'
                : `${exceptions.length} Exception${exceptions.length === 1 ? '' : 's'}`}
            </span>
          </div>
          <h1 className="text-2xl font-semibold text-text tracking-tight">
            Exception Queue
          </h1>
          <p className="text-sm text-text-muted mt-1 max-w-2xl">
            Requests that could not be auto-issued. All other traffic flows
            through the automated pipeline without ITS involvement.
          </p>
        </div>
        <BreakGlassPanel
          state={automation}
          onToggle={(enabled, reason) => {
            setAutomationEnabled(enabled, reason)
            setAutomation(getAutomationState())
            toast.message(
              enabled ? 'Automation resumed' : 'Automation paused',
              {
                description: enabled
                  ? 'New requests will flow through the pipeline.'
                  : `All new requests route to this queue. Reason: ${reason ?? '—'}`,
              },
            )
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 space-y-3">
          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider px-1 flex items-center justify-between">
            <span>Exception Queue ({exceptions.length})</span>
            <span className="font-mono normal-case text-text-dim">
              auto-refresh · 2s
            </span>
          </div>
          {isLoading ? (
            <>
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </>
          ) : exceptions.length === 0 ? (
            <Card>
              <CardBody className="text-center py-10">
                <div className="inline-flex w-10 h-10 rounded-md bg-status-active/10 border border-status-active/30 items-center justify-center mb-3">
                  <ShieldCheck size={18} className="text-status-active" />
                </div>
                <div className="text-sm font-medium text-text mb-1">
                  Automation pipeline healthy
                </div>
                <div className="text-xs text-text-muted max-w-[260px] mx-auto leading-relaxed">
                  No exceptions in queue. All recent requests completed
                  end-to-end without human intervention.
                </div>
              </CardBody>
            </Card>
          ) : (
            exceptions.map((r) => (
              <QueueRow
                key={r.id}
                req={r}
                active={selected === r.id}
                onClick={() => setSelected(r.id)}
              />
            ))
          )}
        </div>

        <div className="lg:col-span-3">
          {active ? (
            <ExceptionDetail
              req={active}
              onApprove={() => approve.mutate(active)}
              onReject={() => reject.mutate(active.id)}
              onRetryNow={() => retryNow.mutate(active)}
              onFailover={() =>
                failover.mutate({
                  req: active,
                  ca: active.failoverCa ?? 'DigiCert',
                })
              }
              onExtendTimeout={() => extend.mutate(active.id)}
              busy={
                approve.isPending ||
                reject.isPending ||
                retryNow.isPending ||
                failover.isPending ||
                extend.isPending
              }
            />
          ) : (
            <Card>
              <CardBody className="text-center py-16">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-bg-subtle border border-border mb-3">
                  <ClipboardCheck size={20} className="text-text-muted" />
                </div>
                <div className="text-sm font-medium text-text mb-1">
                  {exceptions.length === 0
                    ? 'Nothing to review'
                    : 'Select an exception'}
                </div>
                <div className="text-xs text-text-muted max-w-[320px] mx-auto">
                  {exceptions.length === 0
                    ? 'When a request trips a policy rule or the CA returns an error, it will surface here for your review.'
                    : 'Choose an item from the queue to review the failure reason and decide whether to approve an override or reject the request.'}
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function BreakGlassPanel({
  state,
  onToggle,
}: {
  state: { enabled: boolean; reason: string | null }
  onToggle: (enabled: boolean, reason?: string) => void
}) {
  const [showReason, setShowReason] = useState(false)
  const [reason, setReason] = useState('')

  return (
    <Card className={cn(!state.enabled && 'border-status-warn/40 bg-status-warn/5')}>
      <CardBody className="flex items-center gap-3">
        <div
          className={cn(
            'w-9 h-9 rounded-md border flex items-center justify-center shrink-0',
            state.enabled
              ? 'bg-status-active/10 border-status-active/40'
              : 'bg-status-warn/10 border-status-warn/40',
          )}
        >
          {state.enabled ? (
            <Activity size={16} className="text-status-active" />
          ) : (
            <AlertTriangle size={16} className="text-status-warn" />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
            Automation
          </div>
          <div
            className={cn(
              'text-sm font-semibold',
              state.enabled ? 'text-status-active' : 'text-status-warn',
            )}
          >
            {state.enabled ? 'Enabled' : 'Paused'}
          </div>
          {!state.enabled && state.reason && (
            <div className="text-[11px] text-text-muted mt-0.5 font-mono truncate max-w-[240px]">
              {state.reason}
            </div>
          )}
        </div>
        <div className="ml-auto pl-3 border-l border-border">
          {state.enabled ? (
            showReason ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason (audit log)…"
                  className="w-48 bg-bg-card border border-border rounded px-2 py-1.5 text-xs text-text placeholder:text-text-dim focus:border-accent outline-none"
                />
                <Button
                  variant="danger"
                  size="sm"
                  disabled={!reason.trim()}
                  onClick={() => {
                    onToggle(false, reason.trim())
                    setShowReason(false)
                    setReason('')
                  }}
                >
                  <Pause size={12} />
                  Pause
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowReason(false)
                    setReason('')
                  }}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowReason(true)}
                title="Break-glass pause"
                data-autopilot="pause"
              >
                <Pause size={12} />
                Pause
              </Button>
            )
          ) : (
            <Button
              size="sm"
              onClick={() => onToggle(true)}
              data-autopilot="resume"
            >
              <Play size={12} />
              Resume
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  )
}

function QueueRow({
  req,
  active,
  onClick,
}: {
  req: CertRequest
  active: boolean
  onClick: () => void
}) {
  const agency = agencyByCode(req.agency)
  const autoRetrying = !!req.retry
  return (
    <button
      onClick={onClick}
      data-autopilot={`exception-row-${req.id}`}
      className={cn(
        'w-full text-left bg-bg-card border rounded-md p-4 transition-colors',
        active
          ? 'border-accent/60 shadow-glow'
          : 'border-border hover:border-border-strong',
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="font-mono text-sm text-text truncate">{req.domain}</div>
        <span
          className={cn(
            'shrink-0 text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border whitespace-nowrap',
            autoRetrying
              ? 'bg-accent/10 text-accent border-accent/40'
              : 'bg-status-warn/10 text-status-warn border-status-warn/40',
          )}
        >
          {autoRetrying ? 'Auto-retrying' : 'Manual'}
        </span>
      </div>
      <div className="text-xs text-text-muted mb-2">
        {agency.code} · {agency.name}
      </div>
      {req.exceptionCode && (
        <div className="inline-flex items-center gap-1.5 text-[10px] font-mono text-status-warn bg-status-warn/10 border border-status-warn/30 rounded px-1.5 py-0.5 mb-1.5">
          <span className="w-1 h-1 rounded-full bg-status-warn" />
          {CODE_LABEL[req.exceptionCode]}
        </div>
      )}
      <div className="text-xs text-text-muted/90 line-clamp-1">
        {req.exceptionReason ?? 'Routed for manual review'}
      </div>
      <div className="flex items-center gap-2 text-[10px] font-mono text-text-dim mt-2">
        <span>{req.trackingId}</span>
        <span>·</span>
        <span>{req.ca ?? 'GlobalSign'}</span>
        {req.retry && (
          <>
            <span>·</span>
            <span className="text-accent">
              {req.retry.attempt}/{req.retry.maxAttempts}
            </span>
          </>
        )}
      </div>
    </button>
  )
}

function CountdownChip({ targetIso }: { targetIso: string }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [])
  const now = Date.now()
  const diff = Math.max(0, new Date(targetIso).getTime() - now)
  const m = Math.floor(diff / 60000)
  const s = Math.floor((diff % 60000) / 1000)
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-accent">
      <Timer size={11} />
      {m}m {s.toString().padStart(2, '0')}s
    </span>
  )
}

function ExceptionDetail({
  req,
  onApprove,
  onReject,
  onRetryNow,
  onFailover,
  onExtendTimeout,
  busy,
}: {
  req: CertRequest
  onApprove: () => void
  onReject: () => void
  onRetryNow: () => void
  onFailover: () => void
  onExtendTimeout: () => void
  busy: boolean
}) {
  const [steps, setSteps] = useState<PipelineStep[]>(() =>
    getRequestTimeline(req.id),
  )
  useEffect(() => {
    const unsub = subscribeTimeline(req.id, setSteps)
    return unsub
  }, [req.id])

  const agency = agencyByCode(req.agency)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Exception detail</CardTitle>
        <span className="text-[10px] font-mono text-text-dim">
          {req.trackingId}
        </span>
      </CardHeader>
      <CardBody className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Meta label="Domain" value={req.domain} mono />
          <Meta label="Agency" value={`${agency.code} — ${agency.name}`} />
          <Meta label="Server" value={req.serverType} />
          <Meta label="Type" value={req.certType} />
          <Meta label="Contact" value={req.contactEmail} mono />
          <Meta label="Submitted" value={req.createdAt.slice(0, 10)} mono />
        </div>

        <div>
          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">
            Justification
          </div>
          <div className="text-sm text-text bg-bg-subtle border border-border rounded p-3 leading-relaxed">
            {req.justification}
          </div>
        </div>

        <Card className="border-status-warn/40 bg-status-warn/5">
          <CardBody>
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                size={16}
                className="text-status-warn shrink-0 mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-status-warn uppercase tracking-wider">
                    {req.exceptionCode
                      ? CODE_LABEL[req.exceptionCode]
                      : 'Exception'}
                  </span>
                  {req.retry && req.retry.nextRetryAt && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-accent bg-accent/10 border border-accent/30 rounded px-1.5 py-0.5">
                      <RotateCw size={10} />
                      Attempt {req.retry.attempt}/{req.retry.maxAttempts}
                    </span>
                  )}
                </div>
                <div className="text-sm text-text mt-1.5 font-medium">
                  {req.exceptionReason ?? 'Manual review required'}
                </div>
                {req.exceptionDetail && (
                  <div className="text-xs text-text-muted mt-1 leading-relaxed">
                    {req.exceptionDetail}
                  </div>
                )}
                {req.retry?.lastError && (
                  <div className="mt-2 text-[11px] font-mono text-status-danger/90 bg-bg-subtle/60 border border-border rounded px-2 py-1">
                    <span className="text-text-dim">last_error:</span>{' '}
                    {req.retry.lastError}
                  </div>
                )}
                {req.retry?.nextRetryAt && (
                  <div className="flex items-center gap-2 mt-2 text-xs text-text-muted">
                    <Clock size={12} className="text-accent" />
                    <span>Auto-retry in</span>
                    <CountdownChip targetIso={req.retry.nextRetryAt} />
                  </div>
                )}
                {req.exceptionRemediation && (
                  <>
                    <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mt-3">
                      Remediation
                    </div>
                    <div className="text-sm text-text-muted mt-1 leading-relaxed">
                      {req.exceptionRemediation}
                    </div>
                  </>
                )}
              </div>
            </div>
          </CardBody>
        </Card>

        <div>
          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-2">
            Pipeline state
          </div>
          {steps.length > 0 && <AutomationTimeline steps={steps} compact />}
        </div>

        <FallbackActions
          fallbacks={
            req.allowedFallbacks ??
            (req.exceptionCode === 'POLICY_WILDCARD'
              ? ['approve-override', 'reject']
              : ['retry-now', 'reject'])
          }
          failoverCa={req.failoverCa}
          busy={busy}
          onApprove={onApprove}
          onReject={onReject}
          onRetryNow={onRetryNow}
          onFailover={onFailover}
          onExtendTimeout={onExtendTimeout}
        />
      </CardBody>
    </Card>
  )
}

function FallbackActions({
  fallbacks,
  failoverCa,
  busy,
  onApprove,
  onReject,
  onRetryNow,
  onFailover,
  onExtendTimeout,
}: {
  fallbacks: FallbackAction[]
  failoverCa?: string
  busy: boolean
  onApprove: () => void
  onReject: () => void
  onRetryNow: () => void
  onFailover: () => void
  onExtendTimeout: () => void
}) {
  const has = (a: FallbackAction) => fallbacks.includes(a)
  const primary =
    (has('approve-override') && {
      label: 'Approve Override',
      icon: CheckCircle2,
      onClick: onApprove,
      dataAutopilot: 'approve-override',
    }) ||
    (has('retry-now') && {
      label: 'Retry Now',
      icon: RotateCw,
      onClick: onRetryNow,
      dataAutopilot: 'retry-now',
    }) ||
    (has('failover-ca') && {
      label: `Failover to ${failoverCa ?? 'DigiCert'}`,
      icon: GitBranch,
      onClick: onFailover,
      dataAutopilot: 'failover-ca',
    })
  return (
    <div className="border-t border-border pt-5 flex flex-wrap items-center gap-2 justify-end">
      {has('extend-timeout') && (
        <Button
          variant="secondary"
          size="md"
          onClick={onExtendTimeout}
          disabled={busy}
          className="gap-1.5"
        >
          <Clock size={14} />
          Extend timeout
        </Button>
      )}
      {has('failover-ca') && !has('retry-now') && !has('approve-override') && (
        <Button
          variant="secondary"
          size="md"
          onClick={onFailover}
          disabled={busy}
          className="gap-1.5"
          data-autopilot="failover-ca"
        >
          <GitBranch size={14} />
          Failover to {failoverCa ?? 'DigiCert'}
        </Button>
      )}
      <Button
        variant="secondary"
        onClick={onReject}
        disabled={busy}
        className="gap-1.5"
      >
        <XCircle size={14} />
        Reject
      </Button>
      {primary && (
        <Button
          onClick={primary.onClick}
          disabled={busy}
          className="gap-1.5"
          data-autopilot={primary.dataAutopilot}
        >
          <primary.icon size={14} />
          {primary.label}
        </Button>
      )}
    </div>
  )
}

function Meta({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div>
      <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1">
        {label}
      </div>
      <div
        className={cn(
          'text-sm text-text truncate',
          mono && 'font-mono text-xs',
        )}
      >
        {value}
      </div>
    </div>
  )
}

