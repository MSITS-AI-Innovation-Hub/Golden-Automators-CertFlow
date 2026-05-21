import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, Pause, SkipForward, X, CheckCircle2 } from 'lucide-react'
import {
  useAutopilotStore,
  type OverlayPosition,
} from '../store/autopilot'
import { cn } from '../lib/cn'

const OVERLAY_WIDTH = 420

function coordsFor(pos: OverlayPosition): { x: string; y: string } {
  switch (pos) {
    case 'top':
      return { x: `calc(50vw - ${OVERLAY_WIDTH / 2}px)`, y: '88px' }
    case 'top-right':
      return { x: `calc(100vw - ${OVERLAY_WIDTH + 24}px)`, y: '88px' }
    case 'bottom-right':
      return {
        x: `calc(100vw - ${OVERLAY_WIDTH + 24}px)`,
        y: 'calc(100vh - 112px)',
      }
    case 'bottom':
    default:
      return {
        x: `calc(50vw - ${OVERLAY_WIDTH / 2}px)`,
        y: 'calc(100vh - 112px)',
      }
  }
}

export function AutopilotOverlay() {
  const status = useAutopilotStore((s) => s.status)
  const stepIndex = useAutopilotStore((s) => s.stepIndex)
  const script = useAutopilotStore((s) => s.script)
  const skip = useAutopilotStore((s) => s.skip)
  const stop = useAutopilotStore((s) => s.stop)
  const pause = useAutopilotStore((s) => s.pause)
  const resume = useAutopilotStore((s) => s.resume)
  const navigate = useNavigate()

  const step = script[stepIndex]
  const total = script.length

  // Progress: preserves accumulated ms across pauses
  const [progressMs, setProgressMs] = useState(0)
  const baselineRef = useRef(0)

  // reset accumulated progress on step change
  useEffect(() => {
    setProgressMs(0)
    baselineRef.current = 0
  }, [stepIndex])

  useEffect(() => {
    if (status !== 'running') return
    const startedAt = Date.now()
    const baseline = baselineRef.current
    const id = window.setInterval(() => {
      setProgressMs(baseline + (Date.now() - startedAt))
    }, 80)
    return () => {
      window.clearInterval(id)
      // Capture what we had at pause time for the next resume
      baselineRef.current = baseline + (Date.now() - startedAt)
    }
  }, [status, stepIndex])

  if (status === 'idle') return null

  const isFinished = status === 'finished'
  const isPaused = status === 'paused'
  const pct =
    step && !isFinished
      ? Math.min(100, (progressMs / step.durationMs) * 100)
      : 100

  const coords = coordsFor(step?.overlayPosition ?? 'bottom')

  return (
    <div
      className="fixed top-0 left-0 z-50 pointer-events-none"
      style={{
        width: OVERLAY_WIDTH,
        maxWidth: '92vw',
        transform: `translate3d(${coords.x}, ${coords.y}, 0)`,
        transition:
          'transform 820ms cubic-bezier(0.4, 0.0, 0.2, 1)',
        willChange: 'transform',
      }}
    >
      <div className="pointer-events-auto bg-bg-card/95 backdrop-blur-md border border-border-strong rounded-xl shadow-sm overflow-hidden animate-fade-in">
        <div className="px-5 py-4 flex items-center gap-3.5">
          <div
            className={cn(
              'w-11 h-11 rounded-lg border flex items-center justify-center shrink-0',
              isFinished
                ? 'bg-status-active/10 border-status-active/40'
                : 'bg-accent/10 border-accent/40',
            )}
          >
            {isFinished ? (
              <CheckCircle2 size={20} className="text-status-active" />
            ) : (
              <Play size={16} className="text-accent fill-accent" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-accent/90">
                Autopilot
              </span>
              <span className="text-[10px] font-mono text-text-dim">
                {isFinished
                  ? `${total} / ${total}`
                  : `${stepIndex + 1} / ${total}`}
              </span>
            </div>
            <div className="text-[16px] font-semibold text-text leading-[1.25] line-clamp-2 break-words">
              {isFinished ? 'Demo complete' : step?.narration}
            </div>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {!isFinished && (
              <button
                onClick={() => (isPaused ? resume() : pause())}
                className={cn(
                  'w-8 h-8 rounded-md transition-colors flex items-center justify-center',
                  isPaused
                    ? 'text-accent hover:bg-accent/10'
                    : 'text-text-muted hover:text-text hover:bg-bg-subtle',
                )}
                title={isPaused ? 'Resume' : 'Pause'}
                aria-label={isPaused ? 'Resume demo' : 'Pause demo'}
                aria-pressed={isPaused}
              >
                {isPaused ? (
                  <Play size={14} className="fill-accent" />
                ) : (
                  <Pause size={14} />
                )}
              </button>
            )}
            {!isFinished && (
              <button
                onClick={skip}
                className="w-8 h-8 rounded-md text-text-muted hover:text-text hover:bg-bg-subtle transition-colors flex items-center justify-center"
                title="Skip"
                aria-label="Skip step"
              >
                <SkipForward size={14} />
              </button>
            )}
            <button
              onClick={() => {
                stop()
                navigate('/')
              }}
              className="w-8 h-8 rounded-md text-text-muted hover:text-text hover:bg-bg-subtle transition-colors flex items-center justify-center"
              title="Stop"
              aria-label="Stop demo"
            >
              <X size={14} />
            </button>
          </div>
        </div>
        <div className="h-1 bg-bg-subtle relative">
          <div
            className={cn(
              'h-full transition-[width] duration-75 ease-linear',
              isPaused ? 'bg-accent/50' : 'bg-accent',
            )}
            style={{ width: `${pct}%` }}
          />
          {isPaused && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[9px] font-semibold tracking-widest uppercase text-accent bg-bg-card px-1.5 rounded">
                Paused
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
