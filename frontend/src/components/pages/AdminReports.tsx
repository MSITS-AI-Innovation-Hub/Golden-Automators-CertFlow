import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  BarChart3,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  CircleDollarSign,
  Download,
  RefreshCw,
  FileText,
  Mail,
  Clock,
  Power,
  PlayCircle,
  Activity,
} from 'lucide-react'
import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import {
  getReportSummary,
  regenerateAttestation,
  runScheduledReportNow,
  toggleScheduledReport,
} from '../../mocks/api'
import { usePageContext } from '../../hooks/usePageContext'
import type { AttestationPack, ScheduledReport } from '../../types'
import { cn } from '../../lib/cn'

const ATTEST_TINT: Record<AttestationPack['status'], string> = {
  current: 'bg-status-active/10 border-status-active/30 text-status-active',
  'in-progress': 'bg-status-warn/10 border-status-warn/30 text-status-warn',
  overdue: 'bg-status-danger/10 border-status-danger/30 text-status-danger',
}

const ATTEST_LABEL: Record<AttestationPack['status'], string> = {
  current: 'Current',
  'in-progress': 'In progress',
  overdue: 'Overdue',
}

export function AdminReports() {
  usePageContext({ page: 'AdminReports' })

  const { data, isLoading } = useQuery({
    queryKey: ['report-summary'],
    queryFn: getReportSummary,
  })

  const monthlyMax = useMemo(
    () =>
      Math.max(1, ...(data?.monthly ?? []).map((m) => m.issued + m.failed)),
    [data],
  )
  const agencyMax = useMemo(
    () => Math.max(1, ...(data?.byAgency ?? []).map((a) => a.issued)),
    [data],
  )

  if (isLoading || !data) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-12 w-72" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-72" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-accent/40 bg-accent/5 text-accent">
              <BarChart3 size={10} />
              Administration
            </span>
          </div>
          <h1 className="text-2xl font-semibold text-text tracking-tight">
            Reports
          </h1>
          <p className="text-sm text-text-muted mt-1 max-w-3xl">
            Executive view of CertFlow operations across all agencies. Every
            metric on this page is sourced from the same immutable audit log
            that backs SOC 2 / FISMA / CJIS evidence — no separate reporting
            pipeline to maintain or reconcile.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="gap-1.5"
          onClick={() =>
            toast.success('Executive PDF generated', {
              description: '14-page summary · sent to leadership@mda.ms.gov',
            })
          }
        >
          <Download size={13} />
          Export this view (PDF)
        </Button>
      </div>

      {/* Hero KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiTile
          icon={<TrendingUp size={14} className="text-accent" />}
          label="YTD issued"
          value={data.ytdIssued.toLocaleString()}
          delta="+18% YoY"
        />
        <KpiTile
          icon={<ShieldCheck size={14} className="text-status-active" />}
          label="SLA compliance"
          value={`${data.slaPct.toFixed(1)}%`}
          delta="target ≥ 99.5%"
          deltaTint="text-status-active"
        />
        <KpiTile
          icon={<Activity size={14} className="text-accent" />}
          label="Automation rate"
          value={`${data.automationRatePct.toFixed(1)}%`}
          delta="0.8% manual"
        />
        <KpiTile
          icon={<CircleDollarSign size={14} className="text-accent" />}
          label="YTD CA spend"
          value={`$${data.ytdCostUsd.toLocaleString()}`}
          delta="$15.40 / cert blended"
        />
      </div>

      {/* Issuance chart + agency leaderboard */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5">
        <Card>
          <CardHeader>
            <CardTitle>
              <span className="flex items-center gap-2">
                <BarChart3 size={14} className="text-accent" />
                Issuance volume · trailing 12 months
              </span>
            </CardTitle>
            <span className="text-[11px] font-mono text-text-dim">
              issued · failed
            </span>
          </CardHeader>
          <CardBody>
            <div className="flex gap-2 h-44 items-stretch">
              {data.monthly.map((m) => {
                const totalH = ((m.issued + m.failed) / monthlyMax) * 100
                const failedH = (m.failed / Math.max(1, m.issued + m.failed)) * 100
                return (
                  <div
                    key={m.month}
                    className="flex-1 flex flex-col items-center"
                  >
                    <div className="flex-1 w-full flex items-end">
                      <div
                        className="w-full rounded-t bg-accent/80 hover:bg-accent transition-colors relative group"
                        style={{ height: `${totalH}%` }}
                      >
                        {m.failed > 0 && (
                          <div
                            className="absolute top-0 inset-x-0 bg-status-danger/70 rounded-t"
                            style={{ height: `${failedH}%` }}
                          />
                        )}
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-bg-card border border-border text-[10px] font-mono opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
                          {m.issued} ✓ · {m.failed} ✗
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] text-text-dim font-mono mt-1.5">
                      {m.month}
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 pt-3 border-t border-border flex items-center gap-4 text-[11px] text-text-dim">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-accent/80" />
                Issued
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-status-danger/70" />
                Failed (auto-recovered or escalated)
              </span>
              <span className="ml-auto font-mono">
                47-day era began Q1 2026
              </span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <span className="flex items-center gap-2">
                <TrendingUp size={14} className="text-accent" />
                Top agencies · YTD
              </span>
            </CardTitle>
            <span className="text-[11px] font-mono text-text-dim">
              issued · SLA · cost
            </span>
          </CardHeader>
          <CardBody>
            <ul className="space-y-2.5">
              {data.byAgency.slice(0, 6).map((a) => {
                const pct = (a.issued / agencyMax) * 100
                return (
                  <li key={a.code}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] font-bold tracking-tight text-accent w-9 shrink-0">
                          {a.code}
                        </span>
                        <span className="text-text truncate">{a.name}</span>
                      </div>
                      <span className="text-text-muted tabular-nums shrink-0 font-mono">
                        {a.issued}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-bg-subtle border border-border overflow-hidden">
                        <div
                          className="h-full bg-accent"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-text-dim tabular-nums shrink-0 w-12 text-right">
                        {a.slaPct.toFixed(1)}%
                      </span>
                      <span className="text-[10px] font-mono text-text-dim tabular-nums shrink-0 w-14 text-right">
                        ${a.costUsd.toLocaleString()}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardBody>
        </Card>
      </div>

      {/* SLA breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>
            <span className="flex items-center gap-2">
              <Clock size={14} className="text-accent" />
              Pipeline SLA · per step
            </span>
          </CardTitle>
          <span className="text-[11px] font-mono text-text-dim">
            p50 / p95 latency · success rate
          </span>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-bg-subtle/60">
              <tr className="text-[10px] font-semibold tracking-wider uppercase text-text-dim">
                <Th>Step</Th>
                <Th className="text-right">p50</Th>
                <Th className="text-right">p95</Th>
                <Th className="text-right">Success</Th>
                <Th>SLA</Th>
              </tr>
            </thead>
            <tbody>
              {data.slaSteps.map((s) => {
                const ok = s.successRate >= 0.995
                const warn = s.successRate < 0.995 && s.successRate >= 0.99
                return (
                  <tr key={s.step} className="border-t border-border">
                    <Td>
                      <span className="font-mono text-text-muted">{s.step}</span>
                    </Td>
                    <Td className="text-right tabular-nums font-mono text-text">
                      {fmtMs(s.p50Ms)}
                    </Td>
                    <Td className="text-right tabular-nums font-mono text-text-muted">
                      {fmtMs(s.p95Ms)}
                    </Td>
                    <Td className="text-right tabular-nums">
                      <span
                        className={cn(
                          'font-semibold',
                          ok
                            ? 'text-status-active'
                            : warn
                              ? 'text-status-warn'
                              : 'text-status-danger',
                        )}
                      >
                        {(s.successRate * 100).toFixed(2)}%
                      </span>
                    </Td>
                    <Td>
                      <div className="w-32 h-1.5 rounded-full bg-bg-subtle border border-border overflow-hidden">
                        <div
                          className={cn(
                            'h-full',
                            ok
                              ? 'bg-status-active'
                              : warn
                                ? 'bg-status-warn'
                                : 'bg-status-danger',
                          )}
                          style={{
                            width: `${Math.max(0, (s.successRate - 0.97) / 0.03) * 100}%`,
                          }}
                        />
                      </div>
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Attestation packs */}
      <Card>
        <CardHeader>
          <CardTitle>
            <span className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-accent" />
              Compliance attestation
            </span>
          </CardTitle>
          <span className="text-[11px] font-mono text-text-dim">
            evidence packs auto-generated from audit log
          </span>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.attestations.map((a) => (
              <AttestationCard key={a.id} pack={a} />
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Scheduled reports */}
      <Card>
        <CardHeader>
          <CardTitle>
            <span className="flex items-center gap-2">
              <Mail size={14} className="text-accent" />
              Scheduled reports
            </span>
          </CardTitle>
        </CardHeader>
        <ul>
          {data.scheduled.map((r, i) => (
            <ScheduledRow key={r.id} report={r} divider={i > 0} />
          ))}
        </ul>
      </Card>
    </div>
  )
}

function AttestationCard({ pack }: { pack: AttestationPack }) {
  const queryClient = useQueryClient()
  const pct = Math.round((pack.controlsCovered / pack.totalControls) * 100)

  const regen = useMutation({
    mutationFn: () => regenerateAttestation(pack.id),
    onSuccess: (updated) => {
      if (!updated) return
      queryClient.invalidateQueries({ queryKey: ['report-summary'] })
      toast.success(`${updated.framework} pack regenerated`, {
        description: `${updated.evidenceItems.toLocaleString()} evidence items packaged`,
      })
    },
  })

  const dueDate = new Date(pack.nextDueAt)
  const daysUntilDue = Math.round(
    (dueDate.getTime() - Date.now()) / 86_400_000,
  )

  return (
    <div className="border border-border rounded-md p-4 bg-bg-subtle/30">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-text">
              {pack.framework}
            </span>
            <span
              className={cn(
                'text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border',
                ATTEST_TINT[pack.status],
              )}
            >
              {ATTEST_LABEL[pack.status]}
            </span>
          </div>
          <div className="text-[11px] text-text-dim mt-0.5">{pack.scope}</div>
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between text-xs">
        <span className="text-text-dim">Controls covered</span>
        <span className="font-mono tabular-nums text-text">
          {pack.controlsCovered} / {pack.totalControls}
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-bg-subtle border border-border overflow-hidden">
        <div
          className={cn(
            'h-full',
            pack.status === 'current'
              ? 'bg-status-active'
              : pack.status === 'in-progress'
                ? 'bg-status-warn'
                : 'bg-status-danger',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
        <DlMini label="Last generated" value={formatRel(pack.lastGeneratedAt)} />
        <DlMini
          label="Next due"
          value={
            daysUntilDue < 0
              ? `${Math.abs(daysUntilDue)}d overdue`
              : `${daysUntilDue}d`
          }
          tint={
            daysUntilDue < 0
              ? 'text-status-danger'
              : daysUntilDue < 30
                ? 'text-status-warn'
                : 'text-text-muted'
          }
        />
        <DlMini label="Evidence items" value={pack.evidenceItems.toLocaleString()} />
        <DlMini label="Auditor" value={pack.auditor} />
      </dl>

      <div className="mt-3 flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          className="gap-1.5"
          onClick={() => regen.mutate()}
          disabled={regen.isPending}
        >
          <RefreshCw
            size={12}
            className={regen.isPending ? 'animate-spin' : ''}
          />
          {regen.isPending ? 'Generating...' : 'Regenerate'}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className="gap-1.5"
          onClick={() =>
            toast.success(`${pack.framework} bundle downloaded`, {
              description: `${pack.evidenceItems.toLocaleString()} items · NDJSON + PDF cover sheet`,
            })
          }
        >
          <Download size={12} />
          Download
        </Button>
      </div>
    </div>
  )
}

function ScheduledRow({
  report,
  divider,
}: {
  report: ScheduledReport
  divider: boolean
}) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['report-summary'] })

  const toggle = useMutation({
    mutationFn: () => toggleScheduledReport(report.id),
    onSuccess: (updated) => {
      if (!updated) return
      refresh()
      toast.success(
        `${updated.name} ${updated.enabled ? 'enabled' : 'disabled'}`,
      )
    },
  })

  const runNow = useMutation({
    mutationFn: () => runScheduledReportNow(report.id),
    onSuccess: () => {
      refresh()
      toast.success(`${report.name} delivered`, {
        description: `Sent to ${report.recipients.length} recipient(s)`,
      })
    },
  })

  return (
    <li
      className={cn(
        'px-5 py-3 flex items-start gap-4 flex-wrap',
        divider && 'border-t border-border',
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <FileText size={13} className="text-accent shrink-0" />
          <span className="text-sm font-medium text-text">{report.name}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border border-border bg-bg-subtle text-text-dim">
            {report.format}
          </span>
          {!report.enabled && (
            <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border border-border bg-bg-subtle text-text-dim">
              Paused
            </span>
          )}
        </div>
        <div className="text-[11px] text-text-dim mt-1 font-mono truncate">
          {report.cadence}
        </div>
        <div className="text-[11px] text-text-muted mt-0.5 truncate">
          {report.recipients.join(', ')}
        </div>
      </div>

      <div className="text-[11px] text-text-dim font-mono shrink-0 text-right">
        <div>
          Next: {new Date(report.nextRunAt).toLocaleDateString()}
        </div>
        <div className="text-text-muted">
          Last: {formatRel(report.lastRunAt)}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button
          size="sm"
          variant="secondary"
          className="gap-1.5"
          onClick={() => runNow.mutate()}
          disabled={runNow.isPending}
        >
          <PlayCircle size={12} />
          Run now
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className="gap-1.5"
          onClick={() => toggle.mutate()}
          disabled={toggle.isPending}
        >
          <Power size={12} />
          {report.enabled ? 'Pause' : 'Enable'}
        </Button>
      </div>
    </li>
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
  return <td className={cn('px-4 py-2.5 align-middle', className)}>{children}</td>
}

function KpiTile({
  icon,
  label,
  value,
  delta,
  deltaTint,
}: {
  icon: React.ReactNode
  label: string
  value: string
  delta?: string
  deltaTint?: string
}) {
  return (
    <Card>
      <CardBody>
        <div className="flex items-center gap-2 text-[10px] font-semibold tracking-wider uppercase text-text-dim">
          {icon}
          {label}
        </div>
        <div className="text-2xl font-semibold tabular-nums text-text mt-2">
          {value}
        </div>
        {delta && (
          <div
            className={cn(
              'text-[11px] font-mono mt-1',
              deltaTint ?? 'text-text-muted',
            )}
          >
            {delta}
          </div>
        )}
      </CardBody>
    </Card>
  )
}

function DlMini({
  label,
  value,
  tint,
}: {
  label: string
  value: string
  tint?: string
}) {
  return (
    <div className="min-w-0">
      <dt className="text-text-dim">{label}</dt>
      <dd className={cn('font-mono truncate', tint ?? 'text-text-muted')}>
        {value}
      </dd>
    </div>
  )
}

function fmtMs(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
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
