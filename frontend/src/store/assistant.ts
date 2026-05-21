import { create } from 'zustand'
import type { AssistantMessage, PageContext } from '../types'

interface AssistantState {
  open: boolean
  messages: AssistantMessage[]
  pageContext: PageContext | null
  isStreaming: boolean
  setOpen: (open: boolean) => void
  toggle: () => void
  setPageContext: (ctx: PageContext | null) => void
  pushMessage: (m: AssistantMessage) => void
  appendToLastAssistant: (text: string) => void
  finishStreaming: () => void
  setStreaming: (s: boolean) => void
  reset: () => void
}

export const useAssistantStore = create<AssistantState>((set) => ({
  open: false,
  messages: [],
  pageContext: null,
  isStreaming: false,
  setOpen: (open) => set({ open }),
  toggle: () => set((s) => ({ open: !s.open })),
  setPageContext: (pageContext) => set({ pageContext }),
  pushMessage: (m) => set((s) => ({ messages: [...s.messages, m] })),
  appendToLastAssistant: (text) =>
    set((s) => {
      const last = s.messages[s.messages.length - 1]
      if (!last || last.role !== 'assistant') return s
      return {
        messages: [
          ...s.messages.slice(0, -1),
          { ...last, content: last.content + text },
        ],
      }
    }),
  finishStreaming: () =>
    set((s) => {
      const last = s.messages[s.messages.length - 1]
      if (!last) return { isStreaming: false }
      return {
        isStreaming: false,
        messages: [...s.messages.slice(0, -1), { ...last, streaming: false }],
      }
    }),
  setStreaming: (isStreaming) => set({ isStreaming }),
  reset: () => set({ messages: [], isStreaming: false }),
}))
