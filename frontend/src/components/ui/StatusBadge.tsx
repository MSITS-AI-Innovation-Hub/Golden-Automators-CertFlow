import { cn } from '../../lib/cn'
import type { CertStatus } from '../../types'

const LABELS: Record<CertStatus, string> = {
  ACTIVE: 'Active',
  EXPIRING_SOON: 'Expiring Soon',
  EXPIRED: 'Expired',
  PENDING_CA: 'Pending CA',
  REVOKED: 'Revoked',
}

const STYLES: Record<CertStatus, string> = {
  ACTIVE:
    'bg-status-active/10 text-status-active border-status-active/40',
  EXPIRING_SOON:
    'bg-status-warn/10 text-status-warn border-status-warn/40',
  EXPIRED:
    'bg-status-danger/10 text-status-danger border-status-danger/40',
  PENDING_CA:
    'bg-status-info/10 text-status-info border-status-info/40',
  REVOKED:
    'bg-status-pending/10 text-text-dim border-border-strong line-through',
}

const DOTS: Record<CertStatus, string> = {
  ACTIVE: 'bg-status-active',
  EXPIRING_SOON: 'bg-status-warn',
  EXPIRED: 'bg-status-danger',
  PENDING_CA: 'bg-status-info',
  REVOKED: 'bg-status-pending',
}

export function StatusBadge({
  status,
  className,
  withDot = true,
}: {
  status: CertStatus
  className?: string
  withDot?: boolean
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded border whitespace-nowrap',
        STYLES[status],
        className,
      )}
    >
      {withDot && (
        <span
          className={cn('w-1.5 h-1.5 rounded-full', DOTS[status])}
          aria-hidden
        />
      )}
      {LABELS[status]}
    </span>
  )
}
