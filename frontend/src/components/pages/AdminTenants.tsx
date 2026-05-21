import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Building2,
  ChevronRight,
  Users,
  ShieldCheck,
  Gauge,
  CircleDollarSign,
  Clock,
  KeyRound,
  AlertTriangle,
  Check,
  Search,
} from 'lucide-react'
import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import {
  assignPolicyToTenant,
  listPolicies,
  listTenants,
  updateTenantQuota,
} from '../../mocks/api'
import { usePageContext } from '../../hooks/usePageContext'
import type { AgencyCode, PolicySet, Tenant } from '../../types'
import { cn } from '../../lib/cn'

const TIER_TINT: Record<Tenant['tier'], string> = {
  Standard: 'bg-accent/10 border-accent/30 text-accent',
  'High-Security': 'bg-status-danger/10 border-status-danger/30 text-status-danger',
  'Public-Facing': 'bg-status-active/10 border-status-active/30 text-status-active',
}

const STATUS_TINT: Record<Tenant['status'], string> = {
  Active: 'bg-status-active/10 border-status-active/30 text-status-active',
  Onboarding: 'bg-status-warn/10 border-status-warn/30 text-status-warn',
  Suspended: 'bg-status-danger/10 border-status-danger/30 text-status-danger',
}

export function AdminTenants() {
  usePageContext({ page: 'AdminTenants' })
  const [selectedCode, setSelectedCode] = useState<AgencyCode | null>(null)
  const [query, setQuery] = useState('')

  const { data: tenants, isLoading } = useQuery({
    queryKey: ['tenants'],
    queryFn: listTenants,
    refetchInterval: 4000,
  })
  const { data: policies } = useQuery({
    queryKey: ['policies'],
    queryFn: listPolicies,
  })

  const filtered = useMemo(() => {
    const list = tenants ?? []
    if (!query.trim()) return list
    const q = query.toLowerCase()
    return list.filter(
      (t) =>
        t.code.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.contactEmail.toLowerCase().includes(q),
    )
  }, [tenants, query])

  const selected = filtered.find((t) => t.code === selectedCode) ?? null
  const totals = useMemo(() => {
    const list = tenants ?? []
    return {
      count: list.length,
      onboarding: list.filter((t) => t.status === 'Onboarding').length,
      activeCerts: list.reduce((s, t) => s + t.activeCerts, 0),
      ytdCost: list.reduce((s, t) => s + t.ytdCostUsd, 0),
    }
  }, [tenants])

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-accent/40 bg-accent/5 text-accent">
            <Building2 size={10} />
            Administration
          </span>
        </div>
        <h1 className="text-2xl font-semibold text-text tracking-tight">
          Agency Tenants
        </h1>
        <p className="text-sm text-text-muted mt-1 max-w-3xl">
          CertFlow is provisioned as a shared platform across all Mississippi
          state agencies — architected to scale to all 150 executive-branch
          agencies from day one. Each tenant is onboarded with its own policy
          tier, quota, approver chain, and SSO group mapping. MDA retains
          platform ownership; agencies self-administer within their policy
          boundary. Pilot cohort: 10 agencies.
        </p>
      </div>

      {/* Summary tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryTile
          icon={<Building2 size={14} className="text-accent" />}
          label="Tenants"
          value={String(totals.count)}
          hint={totals.onboarding ? `${totals.onboarding} onboarding` : `pilot · ${totals.count} of 150`}
        />
        <SummaryTile
          icon={<ShieldCheck size={14} className="text-status-active" />}
          label="Active certs"
          value={String(totals.activeCerts)}
          hint="across all tenants"
          tint="text-status-active"
        />
        <SummaryTile
          icon={<CircleDollarSign size={14} className="text-accent" />}
          label="YTD CA spend"
          value={`$${totals.ytdCost.toLocaleString()}`}
          hint="chargeback basis"
        />
        <SummaryTile
          icon={<Gauge size={14} className="text-status-warn" />}
          label="Policy violations"
          value="0"
          hint="last 7 days"
          tint="text-status-active"
        />
      </div>

      <div className="grid grid-cols-1 2xl:grid-cols-[minmax(0,1fr)_360px] gap-5">
        {/* Tenant table */}
        <Card className="p-0">
          <CardHeader>
            <CardTitle>
              <span className="flex items-center gap-2">
                <Building2 size={14} className="text-accent" />
                Directory
                <span className="text-text-dim font-normal">
                  · {filtered.length}
                </span>
              </span>
            </CardTitle>
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-dim pointer-events-none"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter tenants..."
                className="w-56 pl-8 pr-3 py-1.5 text-xs bg-bg-subtle border border-border rounded-md text-text placeholder:text-text-dim focus:outline-none focus:border-accent/60"
              />
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-bg-subtle/60">
                <tr className="text-[10px] font-semibold tracking-wider uppercase text-text-dim">
                  <Th>Agency</Th>
                  <Th>Status</Th>
                  <Th>Policy tier</Th>
                  <Th className="text-right">Active</Th>
                  <Th className="text-right">Pending</Th>
                  <Th className="text-right">Exceptions</Th>
                  <Th className="text-right">Quota</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {isLoading &&
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="border-t border-border">
                      <td colSpan={8} className="px-4 py-3">
                        <Skeleton className="h-5 w-full" />
                      </td>
                    </tr>
                  ))}
                {filtered.map((t) => {
                  const quotaPct = Math.min(
                    100,
                    Math.round((t.ytdIssued / t.quotaLimit) * 100),
                  )
                  const isSel = t.code === selectedCode
                  return (
                    <tr
                      key={t.code}
                      data-autopilot={`tenant-row-${t.code}`}
                      onClick={() => setSelectedCode(t.code)}
                      className={cn(
                        'border-t border-border cursor-pointer transition-colors',
                        isSel
                          ? 'bg-accent/5'
                          : 'hover:bg-bg-subtle/60',
                      )}
                    >
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded bg-bg-subtle border border-border flex items-center justify-center text-[10px] font-bold tracking-tight text-accent shrink-0">
                            {t.code}
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-text truncate max-w-[260px]">
                              {t.name}
                            </div>
                            <div className="text-[11px] text-text-dim font-mono truncate max-w-[260px]">
                              {t.contactEmail}
                            </div>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <Pill className={STATUS_TINT[t.status]}>
                          {t.status}
                        </Pill>
                      </Td>
                      <Td>
                        <Pill className={TIER_TINT[t.tier]}>{t.tier}</Pill>
                      </Td>
                      <Td className="text-right tabular-nums">
                        {t.activeCerts}
                      </Td>
                      <Td className="text-right tabular-nums text-text-muted">
                        {t.pendingCerts}
                      </Td>
                      <Td className="text-right tabular-nums">
                        {t.exceptions > 0 ? (
                          <span className="text-status-danger font-semibold">
                            {t.exceptions}
                          </span>
                        ) : (
                          <span className="text-text-dim">—</span>
                        )}
                      </Td>
                      <Td className="text-right">
                        <div className="inline-flex flex-col items-end gap-0.5 min-w-[88px]">
                          <span className="text-[11px] tabular-nums text-text-muted">
                            {t.ytdIssued}/{t.quotaLimit}
                          </span>
                          <div className="w-20 h-1 rounded-full bg-bg-subtle border border-border overflow-hidden">
                            <div
                              className={cn(
                                'h-full',
                                quotaPct >= 80
                                  ? 'bg-status-warn'
                                  : 'bg-accent',
                              )}
                              style={{ width: `${quotaPct}%` }}
                            />
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <ChevronRight
                          size={14}
                          className={cn(
                            'transition-colors',
                            isSel ? 'text-accent' : 'text-text-dim',
                          )}
                        />
                      </Td>
                    </tr>
                  )
                })}
                {!isLoading && filtered.length === 0 && (
                  <tr className="border-t border-border">
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-sm text-text-dim"
                    >
                      No tenants match "{query}".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Detail pane */}
        <div className="space-y-4">
          {selected ? (
            <TenantDetail
              tenant={selected}
              policies={policies ?? []}
              onChange={() => setSelectedCode(selected.code)}
            />
          ) : (
            <Card>
              <CardBody className="flex flex-col items-center justify-center text-center py-10 gap-3">
                <div className="w-12 h-12 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center">
                  <Building2 size={20} className="text-accent" />
                </div>
                <div className="text-sm text-text-muted">
                  Select a tenant to view its policy, quota, approvers, and
                  usage.
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function TenantDetail({
  tenant,
  policies,
  onChange,
}: {
  tenant: Tenant
  policies: PolicySet[]
  onChange: () => void
}) {
  const queryClient = useQueryClient()
  const currentPolicy = policies.find((p) => p.id === tenant.policyId)

  const [quotaDraft, setQuotaDraft] = useState(String(tenant.quotaLimit))
  const isQuotaDirty = quotaDraft.trim() !== String(tenant.quotaLimit)

  const assign = useMutation({
    mutationFn: (policyId: string) =>
      assignPolicyToTenant(tenant.code, policyId),
    onSuccess: (updated) => {
      if (!updated) return
      queryClient.invalidateQueries({ queryKey: ['tenants'] })
      toast.success(`Policy updated for ${updated.code}`, {
        description: `Now enforcing ${updated.tier} tier`,
      })
      onChange()
    },
  })

  const saveQuota = useMutation({
    mutationFn: () =>
      updateTenantQuota(tenant.code, Number(quotaDraft) || 0),
    onSuccess: (updated) => {
      if (!updated) return
      queryClient.invalidateQueries({ queryKey: ['tenants'] })
      toast.success('Quota updated', {
        description: `${updated.code} · ${updated.quotaLimit}/year`,
      })
      setQuotaDraft(String(updated.quotaLimit))
      onChange()
    },
  })

  const quotaPct = Math.min(
    100,
    Math.round((tenant.ytdIssued / tenant.quotaLimit) * 100),
  )

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>
            <span className="flex items-center gap-2">
              <Building2 size={14} className="text-accent" />
              {tenant.code}
              <span className="text-text-dim font-normal">· {tenant.name}</span>
            </span>
          </CardTitle>
          <Pill className={STATUS_TINT[tenant.status]}>{tenant.status}</Pill>
        </CardHeader>
        <CardBody className="space-y-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <DlRow label="Contact" value={tenant.contactEmail} mono />
            <DlRow
              label="Onboarded"
              value={new Date(tenant.onboardedAt).toLocaleDateString()}
            />
            <DlRow label="SSO group" value={tenant.ssoGroup} mono />
            <DlRow label="Policy tier" value={tenant.tier} />
          </dl>

          <div>
            <div className="text-[10px] font-semibold tracking-wider uppercase text-text-dim mb-1.5">
              Approver chain
            </div>
            <div className="space-y-1">
              {tenant.approverChain.map((a, i) => (
                <div
                  key={a}
                  className="flex items-center gap-2 text-xs font-mono text-text-muted"
                >
                  <span className="w-4 h-4 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center text-[9px] font-bold text-accent shrink-0">
                    {i + 1}
                  </span>
                  {a}
                </div>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <span className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-accent" />
              Policy assignment
            </span>
          </CardTitle>
        </CardHeader>
        <CardBody className="space-y-3">
          <div className="space-y-2">
            {policies.map((p) => {
              const active = p.id === tenant.policyId
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={assign.isPending}
                  onClick={() => !active && assign.mutate(p.id)}
                  className={cn(
                    'w-full text-left border rounded-md px-3 py-2.5 transition-colors',
                    active
                      ? 'border-accent bg-accent/5'
                      : 'border-border hover:border-accent/40 hover:bg-bg-subtle/60',
                    assign.isPending && 'opacity-60',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-text">
                          {p.name}
                        </span>
                        <Pill className={TIER_TINT[p.tier]}>{p.tier}</Pill>
                      </div>
                      <div className="text-[11px] text-text-dim mt-0.5">
                        {p.keyAlgorithm}-{p.minKeySize} · {p.maxValidityDays}d
                        max · {p.allowedCas.join(', ')}
                        {p.requiresApproval && ' · human approval'}
                      </div>
                    </div>
                    {active && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-accent shrink-0">
                        <Check size={11} />
                        Assigned
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
          {currentPolicy && (
            <div className="text-[11px] text-text-dim font-mono border-t border-border pt-2">
              Last policy change: {formatRel(currentPolicy.updatedAt)}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <span className="flex items-center gap-2">
              <Gauge size={14} className="text-accent" />
              Quota & usage
            </span>
          </CardTitle>
          <span className="text-[11px] font-mono text-text-dim">YTD 2026</span>
        </CardHeader>
        <CardBody className="space-y-3">
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-[10px] font-semibold tracking-wider uppercase text-text-dim">
                Issued this year
              </span>
              <span className="text-xs font-mono tabular-nums text-text-muted">
                {tenant.ytdIssued} / {tenant.quotaLimit}
              </span>
            </div>
            <div className="h-2 rounded-full bg-bg-subtle border border-border overflow-hidden">
              <div
                className={cn(
                  'h-full transition-all',
                  quotaPct >= 80 ? 'bg-status-warn' : 'bg-accent',
                )}
                style={{ width: `${quotaPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <MiniStat
              icon={<ShieldCheck size={11} />}
              label="Active"
              value={String(tenant.activeCerts)}
            />
            <MiniStat
              icon={<Clock size={11} />}
              label="Pending"
              value={String(tenant.pendingCerts)}
            />
            <MiniStat
              icon={<AlertTriangle size={11} />}
              label="Except."
              value={String(tenant.exceptions)}
              danger={tenant.exceptions > 0}
            />
          </div>

          <div className="flex items-end gap-2 border-t border-border pt-3">
            <div className="flex-1">
              <label className="block text-[10px] font-semibold tracking-wider uppercase text-text-dim mb-1">
                Annual quota
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={quotaDraft}
                onChange={(e) => setQuotaDraft(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm bg-bg-subtle border border-border rounded-md text-text focus:outline-none focus:border-accent/60 font-mono tabular-nums"
              />
            </div>
            <Button
              size="sm"
              variant={isQuotaDirty ? 'primary' : 'secondary'}
              disabled={!isQuotaDirty || saveQuota.isPending}
              onClick={() => saveQuota.mutate()}
            >
              {saveQuota.isPending ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <span className="flex items-center gap-2">
              <CircleDollarSign size={14} className="text-accent" />
              Chargeback
            </span>
          </CardTitle>
        </CardHeader>
        <CardBody className="space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-text-muted">CA cost YTD</span>
            <span className="text-xl font-semibold tabular-nums text-text">
              ${tenant.ytdCostUsd.toLocaleString()}
            </span>
          </div>
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-text-dim">Blended per cert</span>
            <span className="text-text-muted font-mono tabular-nums">
              $
              {(tenant.ytdCostUsd / Math.max(1, tenant.ytdIssued)).toFixed(2)}
            </span>
          </div>
          <div className="text-[11px] text-text-dim border-t border-border pt-2 leading-relaxed">
            Billed monthly via MAGIC journal entry. Entrust contracts
            pass-through · GlobalSign contracts bundled at ITS rate.
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <span className="flex items-center gap-2">
              <Users size={14} className="text-accent" />
              Identity & SSO
            </span>
          </CardTitle>
        </CardHeader>
        <CardBody className="space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-muted">AD group</span>
            <span className="font-mono text-text">{tenant.ssoGroup}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-muted">Role mapping</span>
            <span className="font-mono text-text">Agency Admin</span>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <KeyRound size={11} className="text-text-dim" />
            <span className="text-text-dim">
              Federated via Entra ID → Cognito
            </span>
          </div>
        </CardBody>
      </Card>
    </>
  )
}

function Th({
  children,
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <th className={cn('px-4 py-2.5 text-left font-semibold', className)}>
      {children}
    </th>
  )
}

function Td({
  children,
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  return <td className={cn('px-4 py-3 align-middle', className)}>{children}</td>
}

function Pill({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border',
        className,
      )}
    >
      {children}
    </span>
  )
}

function DlRow({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-semibold tracking-wider uppercase text-text-dim mb-0.5">
        {label}
      </dt>
      <dd
        className={cn(
          'text-text truncate',
          mono && 'font-mono text-[11px]',
        )}
      >
        {value}
      </dd>
    </div>
  )
}

function MiniStat({
  icon,
  label,
  value,
  danger,
}: {
  icon: React.ReactNode
  label: string
  value: string
  danger?: boolean
}) {
  return (
    <div className="border border-border rounded-md px-2 py-1.5 bg-bg-subtle/60">
      <div className="flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase text-text-dim">
        {icon}
        {label}
      </div>
      <div
        className={cn(
          'text-lg font-semibold tabular-nums mt-0.5',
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

function formatRel(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime()
  const days = Math.round(ms / 86400000)
  if (days < 1) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 30) return `${days}d ago`
  const months = Math.round(days / 30)
  return `${months}mo ago`
}
