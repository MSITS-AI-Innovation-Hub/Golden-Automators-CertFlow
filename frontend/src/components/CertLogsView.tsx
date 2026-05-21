import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileText,
  Filter,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Timer,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import type { AuditKind, AuditLogEntry, AgencyCode } from '../types'
import { AGENCIES } from '../mocks/seed'
import { listAllLogs, subscribeAuditLog } from '../mocks/api'
import { Select } from './ui/Input'
import { Button } from './ui/Button'
import { cn } from '../lib/cn'

const KIND_META: Record<
  AuditKind,
  { label: string; Icon: typeof FileText; tint: string }
> = {
  request: { label: 'Request', Icon: FileText, tint: 'text-accent' },
  policy: { label: 'Policy', Icon: ShieldCheck, tint: 'text-status-info' },
  ca: { label: 'CA', Icon: Activity, tint: 'text-accent' },
  install: { label: 'Install', Icon: Wrench, tint: 'text-text' },
  bind: { label: 'Bind', Icon: Wrench, tint: 'text-text' },
  verify: { label: 'Verify', Icon: ShieldCheck, tint: 'text-status-active' },
  deliver: { label: 'Deliver', Icon: Sparkles, tint: 'text-status-active' },
  renewal: { label: 'Renewal', Icon: Timer, tint: 'text-accent' },
  revocation: { label: 'Revocation', Icon: ShieldAlert, tint: 'text-status-danger' },
  admin: { label: 'Admin', Icon: Wrench, tint: 'text-text-muted' },
  exception: { label: 'Exception', Icon: AlertTriangle, tint: 'text-status-warn' },
}

interface CertLogsViewProps {
  entries?: AuditLogEntry[]
  certId?: string
  agencyFilter?: AgencyCode
  showAgencyFilter?: boolean
  liveTail?: boolean
  maxHeight?: string
  compact?: boolean
}

export function CertLogsView({
  entries: initialEntries,
  certId,
  agencyFilter: initialAgencyFilter,
  showAgencyFilter = false,
  liveTail = false,
  maxHeight,
  compact,
}: CertLogsViewProps) {
  const [kindFilter, setKindFilter] = useState<AuditKind | ''>('')
  const [agencyFilter, setAgencyFilter] = useState<AgencyCode | ''>(
    initialAgencyFilter ?? '',
  )
  const [liveTailOn, setLiveTailOn] = useState(liveTail)
  const [all, setAll] = useState<AuditLogEntry[]>(initialEntries ?? [])
  const [sparkle, setSparkle] = useState<string | null>(null)

  // When we're not given explicit entries, subscribe to the global feed
  useEffect(() => {
    if (initialEntries) return
    return subscribeAuditLog((list) => {
      let scoped = list
      if (certId) scoped = scoped.filter((e) => e.certId === certId)
      if (scoped[0]) {
        setSparkle(scoped[0].id)
        window.setTimeout(() => setSparkle(null), 1800)
      }
      setAll(scoped)
    })
  }, [certId, initialEntries])

  // Initial load via API call (in case we want delayed feel)
  useEffect(() => {
    if (initialEntries) return
    void listAllLogs().then((list) => {
      let scoped = list
      if (certId) scoped = scoped.filter((e) => e.certId === certId)
      setAll(scoped)
    })
  }, [certId, initialEntries])

  // Live-tail refetch
  useEffect(() => {
    if (!liveTailOn) return
    const id = window.setInterval(() => {
      void listAllLogs().then((list) => {
        let scoped = list
        if (certId) scoped = scoped.filter((e) => e.certId === certId)
        setAll(scoped)
      })
    }, 2000)
    return () => window.clearInterval(id)
  }, [liveTailOn, certId])

  const filtered = useMemo(() => {
    let out = all
    if (kindFilter) out = out.filter((e) => e.kind === kindFilter)
    if (agencyFilter) out = out.filter((e) => e.agency === agencyFilter)
    return out
  }, [all, kindFilter, agencyFilter])

  const copy = () => {
    navigator.clipboard.writeText(JSON.stringify(filtered, null, 2))
    toast.success(`Copied ${filtered.length} log entries as JSON`)
  }

  const downloadNdjson = () => {
    const blob = new Blob(
      [filtered.map((e) => JSON.stringify(e)).join('\n')],
      { type: 'application/x-ndjson' },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `certflow-audit-${Date.now()}.ndjson`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Downloaded ${filtered.length} events`)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <Filter size={13} className="text-text-muted" />
        <Select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as AuditKind | '')}
          className="h-8 w-40 py-0 text-xs"
        >
          <option value="">All event kinds</option>
          {Object.entries(KIND_META).map(([k, meta]) => (
            <option key={k} value={k}>
              {meta.label}
            </option>
          ))}
        </Select>
        {showAgencyFilter && (
          <Select
            value={agencyFilter}
            onChange={(e) =>
              setAgencyFilter(e.target.value as AgencyCode | '')
            }
            className="h-8 w-40 py-0 text-xs"
          >
            <option value="">All agencies</option>
            {AGENCIES.map((a) => (
              <option key={a.code} value={a.code}>
                {a.code}
              </option>
            ))}
          </Select>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <div className="text-[11px] font-mono text-text-dim">
            {filtered.length} event{filtered.length === 1 ? '' : 's'}
          </div>
          {!certId && (
            <button
              onClick={() => setLiveTailOn((s) => !s)}
              className={cn(
                'inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase px-2 py-1 rounded border',
                liveTailOn
                  ? 'bg-accent/10 text-accent border-accent/40'
                  : 'bg-bg-subtle text-text-muted border-border hover:border-accent/40',
              )}
            >
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  liveTailOn ? 'bg-accent animate-pulse' : 'bg-text-dim',
                )}
              />
              Live tail
            </button>
          )}
          <Button size="sm" variant="secondary" onClick={copy}>
            <Copy size={12} />
            JSON
          </Button>
          <Button size="sm" variant="secondary" onClick={downloadNdjson}>
            <Download size={12} />
            NDJSON
          </Button>
        </div>
      </div>

      <div
        className="border border-border rounded-md bg-bg overflow-y-auto"
        style={{ maxHeight }}
      >
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-text-muted">
            No log entries match.
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {filtered.map((e) => {
              const meta = KIND_META[e.kind]
              const Icon = meta.Icon
              return (
                <li
                  key={e.id}
                  className={cn(
                    'flex items-start gap-3 px-4 py-2.5 transition-colors',
                    sparkle === e.id && 'bg-accent/10 animate-fade-in',
                  )}
                >
                  <div
                    className={cn(
                      'w-7 h-7 rounded border flex items-center justify-center shrink-0 mt-0.5',
                      e.severity === 'error'
                        ? 'bg-status-danger/10 border-status-danger/40'
                        : e.severity === 'warn'
                          ? 'bg-status-warn/10 border-status-warn/40'
                          : 'bg-bg-subtle border-border',
                    )}
                  >
                    {e.severity === 'error' ? (
                      <AlertCircle size={13} className="text-status-danger" />
                    ) : e.severity === 'warn' ? (
                      <AlertTriangle size={13} className="text-status-warn" />
                    ) : (
                      <Icon size={12} className={meta.tint} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-text">
                        {e.event}
                      </span>
                      <span
                        className={cn(
                          'text-[9px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border',
                          'bg-bg-subtle text-text-muted border-border',
                        )}
                      >
                        {meta.label}
                      </span>
                      {e.agency && (
                        <span className="text-[9px] font-mono text-text-dim">
                          {e.agency}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-text-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[11px]">{e.actor}</span>
                      <span className="text-text-dim">·</span>
                      <span className="font-mono text-text-dim">
                        {e.at.slice(0, 10)} {e.at.slice(11, 19)} UTC
                      </span>
                    </div>
                    {e.detail && !compact && (
                      <div className="text-[11px] font-mono text-text-dim mt-1 bg-bg-subtle/60 border border-border rounded px-2 py-1 break-all">
                        {e.detail}
                      </div>
                    )}
                  </div>
                  {e.severity === 'info' && (
                    <Check
                      size={12}
                      className="text-status-active/60 mt-1 shrink-0"
                    />
                  )}
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </div>
  )
}
