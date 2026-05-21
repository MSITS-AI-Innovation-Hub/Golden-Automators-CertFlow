import { useEffect, useRef, useState } from 'react'
import {
  Send,
  X,
  MessageSquarePlus,
  ChevronRight,
} from 'lucide-react'
import { BedrockIcon } from './ui/BedrockIcon'
import { useAssistantStore } from '../store/assistant'
import { mockAssistantResponse } from '../mocks/assistant'
import { Button } from './ui/Button'
import { renderMarkdown } from '../lib/markdown'

const PRESETS = [
  'Which certs expire this month?',
  'Autofill CSR fields for this agency',
  'Explain an OpenSSL error',
]

export function AIAssistant() {
  const {
    open,
    setOpen,
    messages,
    pushMessage,
    appendToLastAssistant,
    finishStreaming,
    setStreaming,
    isStreaming,
    pageContext,
    reset,
  } = useAssistantStore()

  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isStreaming])

  async function send(prompt: string) {
    if (!prompt.trim() || isStreaming) return
    const now = new Date().toISOString()
    pushMessage({
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
      createdAt: now,
    })
    pushMessage({
      id: `a-${Date.now()}`,
      role: 'assistant',
      content: '',
      createdAt: now,
      streaming: true,
    })
    setStreaming(true)
    setInput('')

    const full = mockAssistantResponse(prompt, pageContext)
    const tokens = full.match(/.{1,4}/g) ?? []
    await new Promise((r) => setTimeout(r, 320))
    for (const tok of tokens) {
      await new Promise((r) => setTimeout(r, 14 + Math.random() * 12))
      appendToLastAssistant(tok)
    }
    finishStreaming()
  }

  if (!open) {
    return null
  }

  return (
    <aside className="row-span-2 bg-bg-sidebar border-l border-border flex flex-col min-h-0">
      <div className="h-14 flex items-center justify-between px-4 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-bg-subtle border border-border flex items-center justify-center">
            <BedrockIcon size={16} />
          </div>
          <div>
            <div className="text-sm font-semibold text-text leading-none">
              Assistant
            </div>
            <div className="text-[10px] text-text-dim font-mono leading-none mt-1">
              Amazon Bedrock · Nova Pro
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              onClick={reset}
              className="p-1.5 text-text-muted hover:text-text rounded"
              title="New chat"
              aria-label="New chat"
            >
              <MessageSquarePlus size={14} />
            </button>
          )}
          <button
            onClick={() => setOpen(false)}
            className="p-1.5 text-text-muted hover:text-text rounded"
            aria-label="Close"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {pageContext && (
        <div className="px-4 py-2 border-b border-border shrink-0">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono text-text-muted bg-bg border border-border rounded px-2 py-1">
            <ChevronRight size={10} className="text-accent" />
            <span>
              Context: {pageContext.page}
              {pageContext.domain ? ` · ${pageContext.domain}` : ''}
            </span>
          </div>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="text-center py-4">
              <div className="w-11 h-11 mx-auto rounded-md bg-bg-subtle border border-border flex items-center justify-center mb-3">
                <BedrockIcon size={22} />
              </div>
              <div className="text-sm font-semibold text-text mb-1">
                CertFlow Assistant
              </div>
              <div className="text-xs text-text-muted leading-relaxed px-2">
                Ask about inventory, CSR fields, or paste an error to
                diagnose. Grounded in the live MDA certificate data.
              </div>
            </div>
            <div className="space-y-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => send(p)}
                  className="w-full text-left text-xs text-text-muted bg-bg-card border border-border rounded px-3 py-2 hover:border-accent hover:text-accent transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => <Message key={m.id} message={m} isStreaming={isStreaming} />)
        )}
      </div>

      <div className="p-3 border-t border-border shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
          className="relative"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send(input)
              }
            }}
            rows={2}
            placeholder="Ask anything about certificates…"
            className="w-full bg-bg border border-border rounded px-3 py-2 pr-10 text-sm resize-none focus:border-accent focus:ring-1 focus:ring-accent outline-none placeholder:text-text-dim"
          />
          <Button
            type="submit"
            variant="icon"
            disabled={!input.trim() || isStreaming}
            className="absolute right-1.5 bottom-1.5"
            aria-label="Send"
          >
            <Send size={14} />
          </Button>
        </form>
        <div className="text-[10px] text-text-dim mt-2 text-center font-mono">
          Responses are AI-generated. Verify before acting.
        </div>
      </div>
    </aside>
  )
}

function Message({
  message,
  isStreaming,
}: {
  message: import('../types').AssistantMessage
  isStreaming: boolean
}) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] bg-accent/10 border border-accent/30 text-text rounded-md rounded-tr-sm px-3 py-2 text-sm">
          {message.content}
        </div>
      </div>
    )
  }
  const isLive = message.streaming && isStreaming
  return (
    <div className="flex gap-2.5 animate-fade-in">
      <div className="w-6 h-6 shrink-0 rounded bg-bg-subtle border border-border flex items-center justify-center mt-0.5">
        <BedrockIcon size={13} />
      </div>
      <div className="flex-1 min-w-0 text-text">
        {message.content ? (
          <div className="[&_p]:text-sm [&_p]:leading-relaxed">
            {renderMarkdown(message.content)}
            {isLive && (
              <span className="inline-block w-1.5 h-3.5 bg-accent align-middle ml-0.5 animate-blink" />
            )}
          </div>
        ) : (
          <TypingDots />
        )}
      </div>
    </div>
  )
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-2">
      <span className="w-1.5 h-1.5 rounded-full bg-accent animate-dot1" />
      <span className="w-1.5 h-1.5 rounded-full bg-accent animate-dot2" />
      <span className="w-1.5 h-1.5 rounded-full bg-accent animate-dot3" />
    </div>
  )
}
