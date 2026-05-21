import { useEffect, useRef } from 'react'
import { Check, X, Loader2, Dot } from 'lucide-react'
import type { PipelineStep, StepStatus } from '../types'
import { cn } from '../lib/cn'

interface AutomationTimelineProps {
  steps: PipelineStep[]
  elapsedMs?: number
  compact?: boolean
  autoScrollActive?: boolean
}

function statusIcon(status: StepStatus) {
  if (status === 'done')
    return <Check size={12} strokeWidth={3} className="text-status-active" />
  if (status === 'failed')
    return <X size={12} strokeWidth={3} className="text-status-danger" />
  if (status === 'active')
    return (
      <Loader2
        size={12}
        strokeWidth={2.5}
        className="text-accent animate-spin"
      />
    )
  return <Dot size={12} className="text-text-dim" />
}

function statusRingClass(status: StepStatus) {
  switch (status) {
    case 'done':
      return 'bg-status-active/10 border-status-active/50'
    case 'active':
      return 'bg-accent/10 border-accent ring-4 ring-accent/15'
    case 'failed':
      return 'bg-status-danger/10 border-status-danger/50'
    default:
      return 'bg-bg-subtle border-border'
  }
}

function formatTs(iso: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toISOString().slice(11, 19) + ' UTC'
}

function formatDurationMs(ms?: number) {
  if (ms === undefined) return null
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

export function AutomationTimeline({
  steps,
  elapsedMs,
  compact,
  autoScrollActive = true,
}: AutomationTimelineProps) {
  const activeRef = useRef<HTMLLIElement | null>(null)
  const activeKind = steps.find((s) => s.status === 'active')?.kind

  useEffect(() => {
    if (!autoScrollActive || compact || !activeRef.current) return
    activeRef.current.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    })
  }, [activeKind, autoScrollActive, compact])

  return (
    <ol className="relative">
      <div
        className={cn(
          'absolute left-[11px] top-2 bottom-2 w-px bg-border',
          compact && 'left-[9px]',
        )}
      />
      {steps.map((step, i) => {
        const isActive = step.status === 'active'
        const last = i === steps.length - 1
        return (
          <li
            key={`${step.kind}-${i}`}
            ref={isActive ? activeRef : undefined}
            className={cn(
              'relative flex gap-3 items-start',
              compact ? 'py-1.5' : 'py-2.5',
              !last && 'pb-3',
            )}
          >
            <div
              className={cn(
                'shrink-0 rounded-full border-2 flex items-center justify-center z-10 transition-all',
                compact ? 'w-[18px] h-[18px]' : 'w-6 h-6',
                statusRingClass(step.status),
              )}
            >
              {statusIcon(step.status)}
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={cn(
                    'text-sm font-medium',
                    step.status === 'pending' && 'text-text-dim',
                    step.status === 'failed' && 'text-status-danger',
                    step.status === 'active' && 'text-accent',
                    step.status === 'done' && 'text-text',
                  )}
                >
                  {step.label}
                </span>
                {isActive && elapsedMs !== undefined && (
                  <span className="text-[10px] font-mono text-accent bg-accent/10 border border-accent/40 rounded px-1.5 py-0.5">
                    {(elapsedMs / 1000).toFixed(1)}s elapsed
                  </span>
                )}
                {step.status === 'done' && step.durationMs !== undefined && (
                  <span className="text-[10px] font-mono text-text-dim">
                    {formatDurationMs(step.durationMs)}
                  </span>
                )}
                {step.at && !compact && (
                  <span className="text-[10px] font-mono text-text-dim">
                    {formatTs(step.at)}
                  </span>
                )}
              </div>
              <div className="text-xs text-text-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span className="font-mono text-[11px]">{step.actor}</span>
                {step.note && (
                  <>
                    <span className="text-text-dim">·</span>
                    <span
                      className={cn(
                        step.status === 'failed'
                          ? 'text-status-danger'
                          : 'text-text-muted',
                      )}
                    >
                      {step.note}
                    </span>
                  </>
                )}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
