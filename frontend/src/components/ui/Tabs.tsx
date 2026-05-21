import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export interface TabItem {
  id: string
  label: string
  icon?: ReactNode
}

export function Tabs({
  items,
  active,
  onChange,
  trailing,
  className,
}: {
  items: TabItem[]
  active: string
  onChange: (id: string) => void
  trailing?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 border-b border-border',
        className,
      )}
    >
      <div className="flex items-center -mb-px">
        {items.map((t) => {
          const isActive = t.id === active
          return (
            <button
              key={t.id}
              onClick={() => onChange(t.id)}
              data-tab={t.id}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 transition-colors',
                isActive
                  ? 'border-accent text-accent'
                  : 'border-transparent text-text-muted hover:text-text',
              )}
              aria-selected={isActive}
              role="tab"
            >
              {t.icon}
              {t.label}
            </button>
          )
        })}
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </div>
  )
}
