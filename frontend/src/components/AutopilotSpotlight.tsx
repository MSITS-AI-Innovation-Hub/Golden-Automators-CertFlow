import { useEffect, useState } from 'react'
import { useAutopilotStore } from '../store/autopilot'

/**
 * Renders a dim overlay over the whole viewport with a transparent
 * "hole" (rectangular cutout + glow) around the target element.
 * Used by the autopilot to focus attention on a specific UI element.
 */
export function AutopilotSpotlight() {
  const spotlight = useAutopilotStore((s) => s.spotlight)
  const status = useAutopilotStore((s) => s.status)
  const [tick, setTick] = useState(0)

  // Re-measure on resize / scroll so the cutout follows
  useEffect(() => {
    if (!spotlight) return
    const onChange = () => setTick((n) => n + 1)
    window.addEventListener('resize', onChange)
    window.addEventListener('scroll', onChange, true)
    return () => {
      window.removeEventListener('resize', onChange)
      window.removeEventListener('scroll', onChange, true)
    }
  }, [spotlight])

  if (!spotlight || status === 'idle' || status === 'finished') return null

  // Use the tick to invalidate the cached layout (cheap; cheap re-render)
  void tick

  const captionTop = spotlight.top + spotlight.height + 12

  return (
    <div className="fixed inset-0 z-[60] pointer-events-none">
      {/* Dim everything outside the spotlight rect using box-shadow */}
      <div
        className="absolute rounded-lg transition-all duration-500 ease-out"
        style={{
          top: spotlight.top,
          left: spotlight.left,
          width: spotlight.width,
          height: spotlight.height,
          boxShadow: '0 0 0 9999px rgba(15, 12, 8, 0.62), 0 0 32px 4px rgba(217, 119, 87, 0.55)',
          border: '1px solid rgba(217, 119, 87, 0.85)',
        }}
      />
      {/* Soft inner ring with pulse */}
      <div
        className="absolute rounded-lg pointer-events-none"
        style={{
          top: spotlight.top - 3,
          left: spotlight.left - 3,
          width: spotlight.width + 6,
          height: spotlight.height + 6,
          boxShadow: '0 0 0 1px rgba(217, 119, 87, 0.35) inset',
          animation: 'autopilot-spotlight-pulse 1.6s ease-in-out infinite',
        }}
      />
      {spotlight.caption && (
        <div
          className="absolute rounded-md bg-bg-card border border-accent/60 text-text text-xs px-3 py-1.5 font-medium shadow-lg"
          style={{
            top: captionTop,
            left: Math.max(
              16,
              spotlight.left + spotlight.width / 2 - 100,
            ),
            maxWidth: 240,
          }}
        >
          <span className="text-[10px] uppercase tracking-wider text-accent mr-1.5">
            ▸
          </span>
          {spotlight.caption}
        </div>
      )}

      <style>
        {`
          @keyframes autopilot-spotlight-pulse {
            0%, 100% { opacity: 0.6; }
            50% { opacity: 1; }
          }
        `}
      </style>
    </div>
  )
}
