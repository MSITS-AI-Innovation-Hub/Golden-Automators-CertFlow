import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Card } from './Card'

interface StatCardProps {
  label: string
  value: number | string
  icon?: LucideIcon
  accent?: 'default' | 'warn' | 'danger' | 'info' | 'success'
  hint?: string
}

const ACCENTS: Record<NonNullable<StatCardProps['accent']>, string> = {
  default: 'text-text',
  warn: 'text-status-warn',
  danger: 'text-status-danger',
  info: 'text-status-info',
  success: 'text-status-active',
}

const ICON_BG: Record<NonNullable<StatCardProps['accent']>, string> = {
  default: 'bg-accent/10 text-accent',
  warn: 'bg-status-warn/10 text-status-warn',
  danger: 'bg-status-danger/10 text-status-danger',
  info: 'bg-status-info/10 text-status-info',
  success: 'bg-status-active/10 text-status-active',
}

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'default',
  hint,
}: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-2">
            {label}
          </p>
          <p
            className={cn(
              'text-3xl font-semibold tabular-nums tracking-tight',
              ACCENTS[accent],
            )}
          >
            {value}
          </p>
          {hint && (
            <p className="text-text-dim text-xs mt-1.5">{hint}</p>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              'w-9 h-9 rounded flex items-center justify-center shrink-0',
              ICON_BG[accent],
            )}
          >
            <Icon size={18} strokeWidth={2} />
          </div>
        )}
      </div>
    </Card>
  )
}
