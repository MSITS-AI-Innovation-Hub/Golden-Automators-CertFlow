import { create } from 'zustand'

export type OverlayPosition = 'bottom' | 'top' | 'top-right' | 'bottom-right'

export interface AutopilotStep {
  id: string
  narration: string
  sub?: string
  route?: string
  actionId?: string
  durationMs: number
  overlayPosition?: OverlayPosition
}

export type AutopilotStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'finished'

export interface CursorPosition {
  x: number
  y: number
}

export interface SpotlightRect {
  top: number
  left: number
  width: number
  height: number
  caption?: string
}

interface AutopilotState {
  status: AutopilotStatus
  stepIndex: number
  script: AutopilotStep[]
  context: Record<string, string>
  cursor: CursorPosition | null
  cursorClicking: boolean
  cursorLabel: string | null
  highlightCertIds: string[]
  spotlight: SpotlightRect | null
  start: (script: AutopilotStep[]) => void
  advance: () => void
  skip: () => void
  stop: () => void
  pause: () => void
  resume: () => void
  setContext: (key: string, value: string) => void
  setCursor: (pos: CursorPosition | null) => void
  setCursorClicking: (clicking: boolean) => void
  setCursorLabel: (label: string | null) => void
  setSpotlight: (s: SpotlightRect | null) => void
  highlightCert: (id: string, ttlMs?: number) => void
  clearHighlight: (id: string) => void
}

export const useAutopilotStore = create<AutopilotState>((set, get) => ({
  status: 'idle',
  stepIndex: 0,
  script: [],
  context: {},
  cursor: null,
  cursorClicking: false,
  cursorLabel: null,
  highlightCertIds: [],
  spotlight: null,
  start: (script) =>
    set({
      status: 'running',
      stepIndex: 0,
      script,
      context: {},
      cursor: null,
      cursorClicking: false,
      cursorLabel: null,
      highlightCertIds: [],
      spotlight: null,
    }),
  advance: () => {
    const { stepIndex, script } = get()
    const next = stepIndex + 1
    if (next >= script.length) {
      set({ status: 'finished', cursor: null, cursorLabel: null })
      return
    }
    set({ stepIndex: next })
  },
  skip: () => {
    // If paused, also resume logically — skip should move forward
    const { status } = get()
    if (status === 'paused') set({ status: 'running' })
    get().advance()
  },
  stop: () =>
    set({
      status: 'idle',
      stepIndex: 0,
      cursor: null,
      cursorClicking: false,
      cursorLabel: null,
      highlightCertIds: [],
      spotlight: null,
    }),
  pause: () => {
    if (get().status === 'running') set({ status: 'paused' })
  },
  resume: () => {
    if (get().status === 'paused') set({ status: 'running' })
  },
  setContext: (key, value) =>
    set((s) => ({ context: { ...s.context, [key]: value } })),
  setCursor: (cursor) => set({ cursor }),
  setCursorClicking: (cursorClicking) => set({ cursorClicking }),
  setCursorLabel: (cursorLabel) => set({ cursorLabel }),
  setSpotlight: (spotlight) => set({ spotlight }),
  highlightCert: (id, ttlMs = 9000) => {
    set((s) =>
      s.highlightCertIds.includes(id)
        ? s
        : { highlightCertIds: [...s.highlightCertIds, id] },
    )
    window.setTimeout(() => get().clearHighlight(id), ttlMs)
  },
  clearHighlight: (id) =>
    set((s) => ({
      highlightCertIds: s.highlightCertIds.filter((x) => x !== id),
    })),
}))

export function resolveRoute(
  route: string | undefined,
  context: Record<string, string>,
): string | undefined {
  if (!route) return route
  return route.replace(/:([a-zA-Z_]+)/g, (_, key) => context[key] ?? `:${key}`)
}
