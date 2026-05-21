import { Search, Bell, X } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAssistantStore } from '../../store/assistant'
import { useSearchStore } from '../../store/search'

export function TopBar() {
  const toggle = useAssistantStore((s) => s.toggle)
  const open = useAssistantStore((s) => s.open)
  const query = useSearchStore((s) => s.query)
  const setQuery = useSearchStore((s) => s.setQuery)
  const clearSearch = useSearchStore((s) => s.clear)
  const navigate = useNavigate()
  const location = useLocation()
  return (
    <header className="h-14 border-b border-border flex items-center px-6 gap-4 bg-bg-card min-w-0 overflow-hidden">
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-[10px] font-semibold tracking-widest uppercase text-text-dim hidden md:inline">
          Env
        </span>
        <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-status-warn/40 bg-status-warn/10 text-status-warn">
          Sandbox
        </span>
      </div>

      <div className="flex-1 min-w-0 flex justify-center">
        <div className="relative w-full max-w-md">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim pointer-events-none"
          />
          <input
            id="global-search"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              if (e.target.value && location.pathname !== '/') navigate('/')
            }}
            placeholder="Search certificates, agencies, domains…"
            className="w-full h-8 bg-bg border border-border rounded pl-9 pr-14 text-sm text-text placeholder:text-text-dim focus:border-accent focus:ring-1 focus:ring-accent outline-none"
          />
          {query ? (
            <button
              onClick={() => clearSearch()}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center rounded text-text-dim hover:text-text hover:bg-bg-subtle"
              aria-label="Clear search"
            >
              <X size={12} />
            </button>
          ) : (
            <kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-text-dim border border-border rounded px-1.5 py-0.5 hidden sm:inline-block">
              ⌘K
            </kbd>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          aria-label="Notifications"
          className="h-10 w-10 flex items-center justify-center rounded-md text-text hover:bg-bg-subtle transition-colors"
        >
          <Bell size={20} strokeWidth={1.75} />
        </button>
        <button
          onClick={toggle}
          aria-label="Open AI Assistant (Amazon Bedrock)"
          aria-pressed={open}
          title="AI Assistant · Amazon Bedrock"
          className="h-10 w-10 flex items-center justify-center rounded-md hover:bg-bg-subtle transition-colors"
        >
          <img
            src="/bedrock-logo.png"
            alt=""
            className="h-6 w-6 logo-dark-invert"
          />
        </button>
      </div>
    </header>
  )
}
