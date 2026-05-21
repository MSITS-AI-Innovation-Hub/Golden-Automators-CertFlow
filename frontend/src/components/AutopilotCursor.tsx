import { useAutopilotStore } from '../store/autopilot'

export function AutopilotCursor() {
  const cursor = useAutopilotStore((s) => s.cursor)
  const clicking = useAutopilotStore((s) => s.cursorClicking)
  const label = useAutopilotStore((s) => s.cursorLabel)
  const status = useAutopilotStore((s) => s.status)

  if (status !== 'running' || !cursor) return null

  return (
    <div
      className="fixed top-0 left-0 z-[100] pointer-events-none transition-transform duration-[650ms] ease-out"
      style={{
        transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)`,
        willChange: 'transform',
      }}
      aria-hidden
    >
      <div className="relative">
        <svg
          width="22"
          height="26"
          viewBox="0 0 22 26"
          className="absolute top-0 left-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
        >
          <path
            d="M2 2 L2 18.5 L6.8 14.2 L10 21.8 L12.8 20.6 L9.6 13 L15.6 13 Z"
            fill="#D97757"
            stroke="#FAF9F5"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
        {clicking && (
          <>
            <span
              className="absolute top-[10px] left-[10px] w-3 h-3 rounded-full bg-accent/40"
              style={{ animation: 'autopilot-click-ping 360ms ease-out' }}
            />
            <span
              className="absolute top-[6px] left-[6px] w-5 h-5 rounded-full border-2 border-accent/60"
              style={{ animation: 'autopilot-click-ping 400ms ease-out' }}
            />
          </>
        )}
        {label && (
          <div
            className="absolute left-6 top-5 whitespace-nowrap bg-bg-card border border-accent/50 text-accent text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded shadow-sm"
            style={{ transform: 'translateY(-2px)' }}
          >
            {label}
          </div>
        )}
      </div>
    </div>
  )
}
