import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Plug,
  CheckCircle2,
  AlertTriangle,
  Circle,
  Search,
  X,
  Activity,
  Settings as SettingsIcon,
  Power,
  Zap,
  Clock,
} from 'lucide-react'
import { Card, CardBody } from '../ui/Card'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import {
  connectIntegration,
  listIntegrations,
  testIntegration,
  toggleIntegration,
} from '../../mocks/api'
import { usePageContext } from '../../hooks/usePageContext'
import type {
  Integration,
  IntegrationCategory,
  IntegrationStatus,
} from '../../types'
import { cn } from '../../lib/cn'

const CATEGORIES: (IntegrationCategory | 'All')[] = [
  'All',
  'ITSM',
  'SIEM',
  'Identity',
  'Notifications',
  'Cloud',
]

const STATUS_META: Record<
  IntegrationStatus,
  { label: string; tint: string; icon: typeof CheckCircle2 }
> = {
  connected: {
    label: 'Connected',
    tint: 'bg-status-active/10 border-status-active/30 text-status-active',
    icon: CheckCircle2,
  },
  degraded: {
    label: 'Degraded',
    tint: 'bg-status-warn/10 border-status-warn/30 text-status-warn',
    icon: AlertTriangle,
  },
  available: {
    label: 'Available',
    tint: 'bg-bg-subtle border-border text-text-dim',
    icon: Circle,
  },
  error: {
    label: 'Error',
    tint: 'bg-status-danger/10 border-status-danger/30 text-status-danger',
    icon: AlertTriangle,
  },
}

export function AdminIntegrations() {
  usePageContext({ page: 'AdminIntegrations' })
  const [category, setCategory] = useState<IntegrationCategory | 'All'>('All')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)

  const { data: integrations, isLoading } = useQuery({
    queryKey: ['integrations'],
    queryFn: listIntegrations,
    refetchInterval: 5000,
  })

  const filtered = useMemo(() => {
    const list = integrations ?? []
    return list.filter((i) => {
      if (category !== 'All' && i.category !== category) return false
      if (!query.trim()) return true
      const q = query.toLowerCase()
      return (
        i.name.toLowerCase().includes(q) ||
        i.vendor.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
      )
    })
  }, [integrations, category, query])

  const totals = useMemo(() => {
    const list = integrations ?? []
    return {
      connected: list.filter((i) => i.status === 'connected').length,
      degraded: list.filter((i) => i.status === 'degraded').length,
      available: list.filter((i) => i.status === 'available').length,
      events24h: list.reduce((s, i) => s + i.eventsLast24h, 0),
    }
  }, [integrations])

  const open = (integrations ?? []).find((i) => i.id === openId) ?? null

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-accent/40 bg-accent/5 text-accent">
            <Plug size={10} />
            Administration
          </span>
        </div>
        <h1 className="text-2xl font-semibold text-text tracking-tight">
          Integrations
        </h1>
        <p className="text-sm text-text-muted mt-1 max-w-3xl">
          CertFlow plugs into the systems Mississippi already runs — ServiceNow
          for ticketing, Splunk for audit retention, Entra ID for identity,
          AWS Certificate Manager for cloud delivery. MDA retains a single pane
          of glass; agencies don't need to learn a new tool.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryTile
          icon={<CheckCircle2 size={14} className="text-status-active" />}
          label="Connected"
          value={String(totals.connected)}
          hint="forwarding"
          tint="text-status-active"
        />
        <SummaryTile
          icon={<AlertTriangle size={14} className="text-status-warn" />}
          label="Degraded"
          value={String(totals.degraded)}
          hint="recovering"
          tint={totals.degraded > 0 ? 'text-status-warn' : 'text-text'}
        />
        <SummaryTile
          icon={<Circle size={14} className="text-text-dim" />}
          label="Available"
          value={String(totals.available)}
          hint="not configured"
        />
        <SummaryTile
          icon={<Activity size={14} className="text-accent" />}
          label="Events / 24h"
          value={totals.events24h.toLocaleString()}
          hint="across all targets"
        />
      </div>

      {/* Filter strip */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                'px-2.5 py-1 text-xs font-medium rounded-full border transition-colors',
                category === c
                  ? 'bg-accent text-white border-accent'
                  : 'bg-bg-card border-border text-text-muted hover:border-accent/60 hover:text-text',
              )}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative ml-auto">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-dim pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search integrations..."
            className="w-64 pl-8 pr-3 py-1.5 text-xs bg-bg-card border border-border rounded-md text-text placeholder:text-text-dim focus:outline-none focus:border-accent/60"
          />
        </div>
      </div>

      {/* Catalog grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {isLoading &&
          Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardBody>
                <Skeleton className="h-32 w-full" />
              </CardBody>
            </Card>
          ))}
        {filtered.map((i) => (
          <IntegrationCard
            key={i.id}
            integration={i}
            onOpen={() => setOpenId(i.id)}
          />
        ))}
        {!isLoading && filtered.length === 0 && (
          <Card className="col-span-full">
            <CardBody className="text-center py-10 text-sm text-text-dim">
              No integrations match those filters.
            </CardBody>
          </Card>
        )}
      </div>

      {open && (
        <IntegrationDrawer
          integration={open}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  )
}

function IntegrationCard({
  integration,
  onOpen,
}: {
  integration: Integration
  onOpen: () => void
}) {
  const meta = STATUS_META[integration.status]
  const StatusIcon = meta.icon
  return (
    <Card
      data-autopilot={`integration-${integration.id}`}
      className={cn(
        'cursor-pointer transition-colors hover:border-accent/40',
        integration.status === 'available' && 'opacity-90',
      )}
      onClick={onOpen}
    >
      <CardBody className="space-y-3">
        <div className="flex items-start gap-3">
          <IntegrationLogo integration={integration} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-text truncate">
                {integration.name}
              </span>
            </div>
            <div className="text-[11px] text-text-dim font-mono mt-0.5">
              {integration.vendor} · {integration.category}
            </div>
          </div>
          <span
            className={cn(
              'inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0',
              meta.tint,
            )}
          >
            <StatusIcon size={9} />
            {meta.label}
          </span>
        </div>

        <p className="text-xs text-text-muted leading-relaxed line-clamp-2">
          {integration.description}
        </p>

        {integration.status !== 'available' ? (
          <div className="flex items-center justify-between border-t border-border pt-3 text-[11px] font-mono">
            <span className="text-text-dim">
              <Activity size={10} className="inline mr-1 -mt-0.5" />
              {integration.eventsLast24h.toLocaleString()} ev/24h
            </span>
            <span className="text-text-dim">
              <Clock size={10} className="inline mr-1 -mt-0.5" />
              {formatRel(integration.lastSyncAt)}
            </span>
          </div>
        ) : (
          <div className="border-t border-border pt-3 text-[11px] text-text-dim italic">
            Click to configure
          </div>
        )}
      </CardBody>
    </Card>
  )
}

function IntegrationDrawer({
  integration,
  onClose,
}: {
  integration: Integration
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const meta = STATUS_META[integration.status]
  const StatusIcon = meta.icon

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['integrations'] })

  const toggle = useMutation({
    mutationFn: () => toggleIntegration(integration.id, !integration.enabled),
    onSuccess: (updated) => {
      if (!updated) return
      refresh()
      toast.success(
        `${updated.name} ${updated.enabled ? 'enabled' : 'disabled'}`,
      )
    },
  })

  const test = useMutation({
    mutationFn: () => testIntegration(integration.id),
    onSuccess: (res) => {
      if (!res) return
      refresh()
      if (res.ok) {
        toast.success(`${integration.name} reachable`, {
          description: res.message,
        })
      } else {
        toast.error(`${integration.name} test failed`, {
          description: res.message,
        })
      }
    },
  })

  const connect = useMutation({
    mutationFn: () => connectIntegration(integration.id),
    onSuccess: (updated) => {
      if (!updated) return
      refresh()
      toast.success(`${updated.name} connected`, {
        description: 'Initial handshake successful · forwarding live',
      })
    },
  })

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] h-full bg-bg-card border-l border-border shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-bg-card border-b border-border z-10 px-5 py-4 flex items-start gap-3">
          <IntegrationLogo integration={integration} size={44} />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-text">
              {integration.name}
            </div>
            <div className="text-[11px] text-text-dim font-mono mt-0.5">
              {integration.vendor} · {integration.category}
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1 mt-1.5 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border',
                meta.tint,
              )}
            >
              <StatusIcon size={9} />
              {meta.label}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-autopilot="integration-drawer-close"
            aria-label="Close"
            className="p-1.5 -m-1.5 rounded text-text-dim hover:text-text hover:bg-bg-subtle"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-5">
          <p className="text-sm text-text-muted leading-relaxed">
            {integration.description}
          </p>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {integration.status === 'available' ? (
              <Button
                size="sm"
                onClick={() => connect.mutate()}
                disabled={connect.isPending}
                className="gap-1.5"
              >
                <Plug size={13} />
                {connect.isPending ? 'Connecting...' : 'Connect'}
              </Button>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => test.mutate()}
                  disabled={test.isPending}
                  className="gap-1.5"
                >
                  <Zap size={13} />
                  {test.isPending ? 'Testing...' : 'Test connection'}
                </Button>
                <Button
                  size="sm"
                  variant={integration.enabled ? 'danger' : 'primary'}
                  onClick={() => toggle.mutate()}
                  disabled={toggle.isPending}
                  className="gap-1.5"
                >
                  <Power size={13} />
                  {integration.enabled ? 'Disable' : 'Enable'}
                </Button>
              </>
            )}
          </div>

          {/* Capabilities */}
          <section>
            <SectionHeader icon={<CheckCircle2 size={12} />}>
              Capabilities
            </SectionHeader>
            <ul className="mt-2 space-y-1.5">
              {integration.capabilities.map((c) => (
                <li
                  key={c}
                  className="flex items-start gap-2 text-xs text-text-muted"
                >
                  <span className="w-1 h-1 rounded-full bg-accent mt-1.5 shrink-0" />
                  {c}
                </li>
              ))}
            </ul>
          </section>

          {/* Health stats */}
          {integration.status !== 'available' && (
            <section>
              <SectionHeader icon={<Activity size={12} />}>Health</SectionHeader>
              <div className="grid grid-cols-3 gap-2 mt-2">
                <Stat
                  label="Events / 24h"
                  value={integration.eventsLast24h.toLocaleString()}
                />
                <Stat
                  label="Error rate"
                  value={`${(integration.errorRate * 100).toFixed(1)}%`}
                  danger={integration.errorRate > 0.05}
                />
                <Stat label="Last sync" value={formatRel(integration.lastSyncAt)} />
              </div>
            </section>
          )}

          {/* Config */}
          <section>
            <SectionHeader icon={<SettingsIcon size={12} />}>
              Configuration
            </SectionHeader>
            <dl className="mt-2 space-y-2">
              {integration.config.map((c) => (
                <div
                  key={c.key}
                  className="grid grid-cols-[120px_1fr] gap-3 items-baseline"
                >
                  <dt className="text-[11px] text-text-dim">{c.label}</dt>
                  <dd
                    className={cn(
                      'text-xs text-text truncate',
                      (c.type === 'secret' ||
                        c.type === 'url' ||
                        c.type === 'text') &&
                        'font-mono',
                    )}
                  >
                    {c.value || (
                      <span className="text-text-dim italic font-sans">
                        not set
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Recent activity */}
          {integration.recent.length > 0 && (
            <section data-autopilot="integration-recent-activity">
              <SectionHeader icon={<Clock size={12} />}>
                Recent activity
              </SectionHeader>
              <ol className="mt-2 space-y-2">
                {integration.recent.map((r, idx) => (
                  <li
                    key={idx}
                    className="border-l-2 pl-3 py-1"
                    style={{
                      borderColor:
                        r.severity === 'error'
                          ? 'var(--color-status-danger, #ef4444)'
                          : r.severity === 'warn'
                            ? 'var(--color-status-warn, #f59e0b)'
                            : 'var(--color-accent, #d97757)',
                    }}
                  >
                    <div className="text-xs text-text">{r.message}</div>
                    <div className="text-[10px] text-text-dim font-mono mt-0.5">
                      {formatRel(r.at)}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

function IntegrationLogo({
  integration,
  size,
}: {
  integration: Integration
  size: number
}) {
  const [errored, setErrored] = useState(false)
  const showImg = !!integration.iconUrl && !errored
  const isLightTile = isLightHex(integration.iconTint)
  return (
    <div
      className={cn(
        'rounded-md flex items-center justify-center shrink-0 overflow-hidden',
        isLightTile && 'border border-border',
      )}
      style={{
        backgroundColor: integration.iconTint,
        width: size,
        height: size,
      }}
    >
      {showImg ? (
        <img
          src={integration.iconUrl}
          alt={`${integration.name} logo`}
          className="object-contain"
          style={{ width: size * 0.66, height: size * 0.66 }}
          onError={() => setErrored(true)}
        />
      ) : (
        <span
          className={cn('font-bold', isLightTile ? 'text-text' : 'text-white')}
          style={{ fontSize: size * 0.34 }}
        >
          {integration.iconLetter}
        </span>
      )}
    </div>
  )
}

function isLightHex(hex: string): boolean {
  const m = hex.replace('#', '')
  if (m.length !== 6) return false
  const r = parseInt(m.slice(0, 2), 16)
  const g = parseInt(m.slice(2, 4), 16)
  const b = parseInt(m.slice(4, 6), 16)
  // YIQ luminance — >= 200 is "light" enough that we need a border + dark text
  return (r * 299 + g * 587 + b * 114) / 1000 >= 200
}

function SectionHeader({
  icon,
  children,
}: {
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider uppercase text-text-dim">
      {icon}
      {children}
    </div>
  )
}

function Stat({
  label,
  value,
  danger,
}: {
  label: string
  value: string
  danger?: boolean
}) {
  return (
    <div className="border border-border rounded px-2 py-1.5 bg-bg-subtle/40">
      <div className="text-[10px] font-semibold tracking-wider uppercase text-text-dim">
        {label}
      </div>
      <div
        className={cn(
          'text-sm font-semibold tabular-nums mt-0.5 truncate',
          danger ? 'text-status-danger' : 'text-text',
        )}
      >
        {value}
      </div>
    </div>
  )
}

function SummaryTile({
  icon,
  label,
  value,
  hint,
  tint,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint: string
  tint?: string
}) {
  return (
    <Card>
      <CardBody className="flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-accent/10 border border-accent/30 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div>
          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
            {label}
          </div>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span
              className={cn(
                'text-xl font-semibold tabular-nums',
                tint ?? 'text-text',
              )}
            >
              {value}
            </span>
            <span className="text-[11px] text-text-dim">{hint}</span>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}

function formatRel(iso: string | null): string {
  if (!iso) return 'never'
  const ms = Date.now() - new Date(iso).getTime()
  const mins = Math.round(ms / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.round(hrs / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.round(days / 30)
  return `${months}mo ago`
}

