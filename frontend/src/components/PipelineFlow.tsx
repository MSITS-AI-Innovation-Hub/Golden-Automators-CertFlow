import { useEffect, useRef } from 'react'
import { Check, X, Loader2 } from 'lucide-react'
import type { PipelineStep } from '../types'
import { cn } from '../lib/cn'

interface PipelineFlowProps {
  steps: PipelineStep[]
  elapsedMs?: number
}

const SHORT: Record<string, string> = {
  REQUEST_SUBMITTED: 'Request',
  AUTO_RENEWAL_TRIGGERED: 'Auto',
  POLICY_CHECK: 'Policy',
  CAA_PRECHECK: 'CAA',
  CSR_GENERATED: 'CSR',
  CA_SUBMITTED: 'CA Submit',
  CA_VALIDATING: 'Validate',
  CA_ISSUED: 'Issued',
  PFX_BUNDLED: 'Bundle',
  INSTALLED: 'Install',
  BINDING_UPDATED: 'Bind',
  VERIFIED_LIVE: 'Verify',
  FORTIMANAGER_SYNCED: 'FortiMgr',
  DELIVERED: 'Notify',
  EXCEPTION: 'Exception',
}

export function PipelineFlow({ steps, elapsedMs }: PipelineFlowProps) {
  // Filter out the EXCEPTION step for the main flow — exceptions are rendered separately
  const flow = steps.filter((s) => s.kind !== 'EXCEPTION')
  const activeIdx = flow.findIndex((s) => s.status === 'active')
  const doneCount = flow.filter((s) => s.status === 'done').length
  const failedIdx = flow.findIndex((s) => s.status === 'failed')
  const current = activeIdx >= 0 ? flow[activeIdx] : failedIdx >= 0 ? flow[failedIdx] : flow[doneCount - 1]
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const activeNodeRef = useRef<HTMLLIElement | null>(null)

  useEffect(() => {
    activeNodeRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    })
  }, [activeIdx, failedIdx])

  return (
    <div>
      {/* Current-step hero line */}
      <div className="flex items-end justify-between gap-4 mb-5 flex-wrap">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-text-dim mb-1.5">
            Current step
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span
              className={cn(
                'text-2xl font-semibold tracking-tight',
                current?.status === 'failed' ? 'text-status-danger' : 'text-text',
              )}
            >
              {current?.label ?? '—'}
            </span>
            {current?.status === 'active' && elapsedMs !== undefined && (
              <span className="inline-flex items-center gap-1 text-xs font-mono text-accent bg-accent/10 border border-accent/40 rounded-md px-2 py-1">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                {(elapsedMs / 1000).toFixed(1)}s live
              </span>
            )}
          </div>
          <div className="text-xs text-text-muted font-mono mt-1">
            {current?.actor}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-text-dim mb-1.5">
            Progress
          </div>
          <div className="flex items-baseline gap-1 justify-end">
            <span className="text-3xl font-semibold tabular-nums text-accent">
              {doneCount}
            </span>
            <span className="text-base font-mono text-text-dim">
              / {flow.length}
            </span>
          </div>
        </div>
      </div>

      {/* Horizontal flow */}
      <div
        ref={scrollRef}
        className="overflow-x-auto -mx-5 px-5 pb-2"
      >
        <ol className="flex items-start min-w-max">
          {flow.map((step, i) => (
            <li
              key={`${step.kind}-${i}`}
              ref={step.status === 'active' ? activeNodeRef : undefined}
              className="flex items-start shrink-0"
            >
              <FlowNode step={step} />
              {i < flow.length - 1 && (
                <Connector
                  from={step.status}
                  to={flow[i + 1].status}
                />
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

function FlowNode({ step }: { step: PipelineStep }) {
  const s = step.status
  return (
    <div className="flex flex-col items-center w-[72px]">
      <div className="relative">
        {s === 'active' && (
          <span className="absolute inset-0 -m-2 rounded-full bg-accent/20 animate-ping" />
        )}
        <div
          className={cn(
            'relative w-9 h-9 rounded-full border-2 flex items-center justify-center transition-colors',
            s === 'done' &&
              'bg-status-active/15 border-status-active text-status-active',
            s === 'active' && 'bg-accent/20 border-accent text-accent',
            s === 'failed' &&
              'bg-status-danger/15 border-status-danger text-status-danger',
            s === 'pending' &&
              'bg-bg-subtle border-border text-text-dim',
          )}
        >
          {s === 'done' && <Check size={15} strokeWidth={3} />}
          {s === 'failed' && <X size={15} strokeWidth={3} />}
          {s === 'active' && (
            <Loader2 size={15} strokeWidth={2.5} className="animate-spin" />
          )}
          {s === 'pending' && (
            <span className="w-1.5 h-1.5 rounded-full bg-text-dim" />
          )}
        </div>
      </div>
      <div
        className={cn(
          'mt-2.5 text-[10px] font-semibold tracking-widest uppercase text-center leading-tight',
          s === 'done' && 'text-status-active',
          s === 'active' && 'text-accent',
          s === 'failed' && 'text-status-danger',
          s === 'pending' && 'text-text-dim',
        )}
      >
        {SHORT[step.kind] ?? step.kind}
      </div>
      {step.durationMs !== undefined && s === 'done' && (
        <div className="mt-1 text-[10px] font-mono text-text-dim">
          {step.durationMs < 1000
            ? `${step.durationMs}ms`
            : `${(step.durationMs / 1000).toFixed(1)}s`}
        </div>
      )}
    </div>
  )
}

function Connector({
  from,
  to,
}: {
  from: PipelineStep['status']
  to: PipelineStep['status']
}) {
  const leftDone = from === 'done'
  const rightTouched = to === 'done' || to === 'active' || to === 'failed'
  return (
    <div className="mt-[17px] h-0.5 w-4 bg-border rounded shrink-0 relative overflow-hidden">
      <div
        className={cn(
          'h-full rounded transition-all duration-500',
          leftDone && rightTouched
            ? 'w-full bg-accent'
            : leftDone
              ? 'w-1/2 bg-accent'
              : 'w-0',
        )}
      />
    </div>
  )
}
