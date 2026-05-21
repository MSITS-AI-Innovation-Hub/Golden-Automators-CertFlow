import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  CheckCircle2,
  Copy,
  ArrowRight,
  ShieldCheck,
  Lock,
  FileLock2,
  AlertTriangle,
  Download,
  Activity,
  GitBranch,
  ListOrdered,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../ui/Button'
import { Tabs } from '../ui/Tabs'
import { usePageContext } from '../../hooks/usePageContext'
import { PipelineFlow } from '../PipelineFlow'
import { PipelineFlowchart, FlowchartLegend } from '../PipelineFlowchart'
import {
  getRequestByTrackingId,
  getRequestTimeline,
  subscribeTimeline,
} from '../../mocks/api'
import { BedrockIcon } from '../ui/BedrockIcon'
import type { CertRequest, PipelineStep } from '../../types'
import { cn } from '../../lib/cn'

export function ConfirmationScreen() {
  const { trackingId } = useParams()
  const navigate = useNavigate()
  usePageContext({ page: 'ConfirmationScreen' })

  const [request, setRequest] = useState<CertRequest | null>(null)
  const [steps, setSteps] = useState<PipelineStep[]>([])
  const [elapsedMs, setElapsedMs] = useState(0)
  const [tab, setTab] = useState<'timeline' | 'flowchart'>('timeline')
  const startRef = useRef<number | null>(null)

  useEffect(() => {
    if (!trackingId) return
    let mounted = true
    ;(async () => {
      const req = await getRequestByTrackingId(trackingId)
      if (!mounted) return
      setRequest(req)
      if (!req) return
      setSteps(getRequestTimeline(req.id))
      const unsub = subscribeTimeline(req.id, (s) => setSteps(s))
      return () => unsub()
    })()
    return () => {
      mounted = false
    }
  }, [trackingId])

  useEffect(() => {
    const hasActive = steps.some((s) => s.status === 'active')
    if (!hasActive) {
      startRef.current = null
      return
    }
    if (startRef.current === null) startRef.current = Date.now()
    const interval = window.setInterval(() => {
      setElapsedMs(Date.now() - (startRef.current ?? Date.now()))
    }, 100)
    return () => window.clearInterval(interval)
  }, [steps])

  const copy = () => {
    if (trackingId) {
      navigator.clipboard.writeText(trackingId)
      toast.success('Tracking ID copied')
    }
  }

  const isException = request?.status === 'EXCEPTION'
  const isDelivered = request?.status === 'DELIVERED'
  const isInFlight = !isException && !isDelivered

  const totalElapsed = steps
    .filter((s) => s.durationMs !== undefined)
    .reduce((sum, s) => sum + (s.durationMs ?? 0), 0)

  return (
    <div className="space-y-5">
      {/* Hero banner — state-specific treatment */}
      <div
        className={cn(
          'relative overflow-hidden rounded-xl border shadow-sm px-6 py-5',
          isDelivered &&
            'bg-gradient-to-br from-status-active/15 via-bg-card to-bg-card border-status-active/40',
          isException &&
            'bg-gradient-to-br from-status-warn/15 via-bg-card to-bg-card border-status-warn/40',
          isInFlight &&
            'bg-gradient-to-br from-accent/15 via-bg-card to-bg-card border-accent/40',
        )}
      >
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-4 min-w-0">
            <div
              className={cn(
                'w-12 h-12 rounded-lg flex items-center justify-center shrink-0 shadow-sm',
                isDelivered && 'bg-status-active/20 text-status-active',
                isException && 'bg-status-warn/20 text-status-warn',
                isInFlight && 'bg-accent/20',
              )}
            >
              {isException ? (
                <AlertTriangle size={22} />
              ) : isDelivered ? (
                <CheckCircle2 size={22} />
              ) : (
                <BedrockIcon size={28} />
              )}
            </div>
            <div className="min-w-0">
              <div
                className={cn(
                  'text-[10px] font-semibold tracking-[0.2em] uppercase mb-1',
                  isDelivered && 'text-status-active',
                  isException && 'text-status-warn',
                  isInFlight && 'text-accent',
                )}
              >
                {isDelivered
                  ? 'Delivered'
                  : isException
                    ? 'Exception'
                    : 'Pipeline live'}
              </div>
              <h1 className="text-2xl font-semibold text-text tracking-tight leading-tight">
                {isException
                  ? 'Routed to Exception Queue'
                  : isDelivered
                    ? 'Certificate delivered'
                    : 'Automated pipeline running'}
              </h1>
              <div className="flex items-center gap-3 text-sm text-text-muted mt-2 flex-wrap font-mono">
                <span className="text-text">{request?.domain ?? '—'}</span>
                <span className="text-text-dim">·</span>
                <button
                  onClick={copy}
                  className="inline-flex items-center gap-1 text-accent hover:text-accent-hover"
                  title="Copy tracking ID"
                >
                  {trackingId}
                  <Copy size={11} />
                </button>
                {isDelivered && (
                  <>
                    <span className="text-text-dim">·</span>
                    <span className="text-text-muted">
                      {(totalElapsed / 1000).toFixed(1)}s end-to-end
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          {/* Action column */}
          <div className="flex items-center gap-2 shrink-0">
            {isDelivered && (
              <Button
                onClick={() => toast.success('Download initiated (demo)')}
                className="gap-1.5"
              >
                <Download size={14} />
                Download PFX
              </Button>
            )}
            {isException && (
              <Button
                onClick={() => navigate('/admin')}
                className="gap-1.5"
              >
                <ArrowRight size={14} />
                Exception Queue
              </Button>
            )}
            {isInFlight && (
              <div className="inline-flex items-center gap-1.5 bg-accent/10 border border-accent/40 text-accent font-mono text-xs px-3 py-2 rounded-md">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                LIVE
              </div>
            )}
            <Link to="/">
              <Button variant="secondary">Dashboard</Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Pipeline — tabbed: horizontal timeline OR architectural flowchart */}
      <section className="bg-bg-card border border-border rounded-xl shadow-xs overflow-hidden">
        <Tabs
          className="px-5 pt-1"
          active={tab}
          onChange={(id) => setTab(id as 'timeline' | 'flowchart')}
          items={[
            {
              id: 'timeline',
              label: 'Timeline',
              icon: <ListOrdered size={14} />,
            },
            {
              id: 'flowchart',
              label: 'Flowchart',
              icon: <GitBranch size={14} />,
            },
          ]}
          trailing={tab === 'flowchart' ? <FlowchartLegend className="mr-1 pb-2" /> : null}
        />
        {tab === 'timeline' ? (
          <div className="px-5 py-5">
            <PipelineFlow steps={steps} elapsedMs={elapsedMs} />
          </div>
        ) : (
          <div className="p-4 bg-bg">
            <PipelineFlowchart steps={steps} ca={request?.ca ?? 'GlobalSign'} />
          </div>
        )}
      </section>

      {/* Security seals — horizontal ribbon, different visual style */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-0 border border-border rounded-xl shadow-xs overflow-hidden">
        <SealRibbon
          icon={Lock}
          title="Private key"
          body="AWS Secrets Manager · KMS-encrypted · scoped IAM"
        />
        <SealRibbon
          icon={ShieldCheck}
          title="Audit trail"
          body={`${steps.filter((s) => s.at).length} events · append-only · S3 Object Lock (7y)`}
        />
        <SealRibbon
          icon={FileLock2}
          title="CA link"
          body={`${request?.ca ?? 'GlobalSign'} · mTLS · egress allowlisted`}
        />
      </section>

      {/* Exception detail if applicable */}
      {isException && request?.exceptionReason && (
        <section className="bg-status-warn/5 border border-status-warn/40 rounded-xl px-5 py-4">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={18}
              className="text-status-warn shrink-0 mt-0.5"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-status-warn uppercase tracking-wider mb-1">
                {request.exceptionCode ?? 'Exception'}
              </div>
              <div className="text-sm text-text font-medium">
                {request.exceptionReason}
              </div>
              {request.exceptionDetail && (
                <div className="text-xs text-text-muted mt-1 leading-relaxed">
                  {request.exceptionDetail}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {isInFlight && (
        <div className="flex items-center justify-center gap-2 text-xs text-text-dim">
          <Activity size={12} className="text-accent" />
          Agency receives secure download link when the pipeline completes.
        </div>
      )}
    </div>
  )
}

function SealRibbon({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof Lock
  title: string
  body: string
}) {
  return (
    <div className="flex items-start gap-3 p-4 bg-bg-card border-r border-border last:border-r-0">
      <div className="w-8 h-8 rounded bg-status-active/10 border border-status-active/30 flex items-center justify-center shrink-0">
        <Icon size={14} className="text-status-active" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-semibold tracking-wider uppercase text-text">
          {title}
        </div>
        <div className="text-xs text-text-muted mt-0.5 leading-snug font-mono">
          {body}
        </div>
      </div>
    </div>
  )
}
