import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Download,
  Eye,
  RefreshCw,
} from 'lucide-react'
import { renewCertificate } from '../mocks/api'
import type { Certificate } from '../types'
import { StatusBadge } from './ui/StatusBadge'
import { agencyByCode, daysLeft } from '../mocks/seed'
import { cn } from '../lib/cn'
import { useAutopilotStore } from '../store/autopilot'
import { useSearchStore } from '../store/search'
import { Sparkle, Search } from 'lucide-react'

type SortKey = 'domain' | 'agency' | 'expiresAt' | 'status' | 'ca' | 'type'
type SortDir = 'asc' | 'desc'

const STATUS_ORDER: Record<Certificate['status'], number> = {
  EXPIRED: 0,
  EXPIRING_SOON: 1,
  PENDING_CA: 2,
  ACTIVE: 3,
  REVOKED: 4,
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toISOString().slice(0, 10)
}

function compare(a: Certificate, b: Certificate, key: SortKey): number {
  switch (key) {
    case 'domain':
      return a.domain.localeCompare(b.domain)
    case 'agency':
      return a.agency.localeCompare(b.agency)
    case 'ca':
      return a.ca.localeCompare(b.ca)
    case 'type':
      return a.type.localeCompare(b.type)
    case 'status':
      return STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
    case 'expiresAt':
      if (!a.expiresAt) return 1
      if (!b.expiresAt) return -1
      return new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime()
  }
}

export function CertTable({ certs }: { certs: Certificate[] }) {
  const [sortKey, setSortKey] = useState<SortKey>('expiresAt')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const highlightIds = useAutopilotStore((s) => s.highlightCertIds)
  const isNew = (id: string) => highlightIds.includes(id)
  const query = useSearchStore((s) => s.query)
  const clearSearch = useSearchStore((s) => s.clear)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const renewMutation = useMutation({
    mutationFn: (certId: string) => renewCertificate(certId),
    onSuccess: (req) => {
      if (!req) return
      queryClient.invalidateQueries({ queryKey: ['certs'] })
      queryClient.invalidateQueries({ queryKey: ['summary'] })
      toast.success('Renewal initiated', {
        description: `Pipeline running for ${req.domain} · no form needed`,
      })
      navigate(`/request/confirmation/${req.trackingId}`)
    },
  })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return certs
    return certs.filter((c) => {
      const agency = agencyByCode(c.agency)
      return (
        c.domain.toLowerCase().includes(q) ||
        c.agency.toLowerCase().includes(q) ||
        agency.name.toLowerCase().includes(q) ||
        c.ca.toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q)
      )
    })
  }, [certs, query])

  const sorted = useMemo(() => {
    const copy = [...filtered]
    copy.sort((a, b) => {
      const res = compare(a, b, sortKey)
      return sortDir === 'asc' ? res : -res
    })
    return copy
  }, [filtered, sortKey, sortDir])

  function onHeaderClick(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir(key === 'expiresAt' ? 'asc' : 'asc')
    }
  }

  return (
    <div className="overflow-hidden border border-border rounded-lg bg-bg-card shadow-xs">
      {query && (
        <div className="px-4 py-2 border-b border-border bg-accent/5 flex items-center gap-2 text-xs">
          <Search size={12} className="text-accent" />
          <span className="text-text-muted">
            Filtering by{' '}
            <span className="font-mono text-accent">&quot;{query}&quot;</span>
            {' · '}
            <span className="text-text">
              {sorted.length} of {certs.length} certificates
            </span>
          </span>
          <button
            onClick={clearSearch}
            className="ml-auto text-[10px] font-semibold tracking-wider uppercase text-text-muted hover:text-accent"
          >
            Clear
          </button>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-bg-subtle/60 border-b border-border">
              <Th
                sortKey="domain"
                current={sortKey}
                dir={sortDir}
                onClick={onHeaderClick}
              >
                Domain
              </Th>
              <Th
                sortKey="agency"
                current={sortKey}
                dir={sortDir}
                onClick={onHeaderClick}
              >
                Agency
              </Th>
              <Th
                sortKey="ca"
                current={sortKey}
                dir={sortDir}
                onClick={onHeaderClick}
              >
                CA
              </Th>
              <Th
                sortKey="type"
                current={sortKey}
                dir={sortDir}
                onClick={onHeaderClick}
              >
                Type
              </Th>
              <Th sortKey={null}>Issued</Th>
              <Th
                sortKey="expiresAt"
                current={sortKey}
                dir={sortDir}
                onClick={onHeaderClick}
              >
                Expires
              </Th>
              <Th sortKey={null} align="right">
                Days
              </Th>
              <Th
                sortKey="status"
                current={sortKey}
                dir={sortDir}
                onClick={onHeaderClick}
              >
                Status
              </Th>
              <Th sortKey={null} align="right">
                Actions
              </Th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => {
              const dl = daysLeft(c.expiresAt)
              const fresh = isNew(c.id)
              return (
                <tr
                  key={c.id}
                  className={cn(
                    'border-b border-border last:border-0 transition-colors group',
                    fresh
                      ? 'cert-row-fresh'
                      : 'hover:bg-bg-subtle/60',
                  )}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/certificates/${c.id}`}
                        className="font-mono text-[13px] text-text hover:text-accent"
                      >
                        {c.domain}
                      </Link>
                      {fresh && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-accent/50 bg-accent/10 text-accent animate-pulse">
                          <Sparkle size={8} className="fill-accent" />
                          New
                        </span>
                      )}
                    </div>
                    {c.san.length > 0 && (
                      <div className="text-[10px] text-text-dim font-mono mt-0.5">
                        +{c.san.length} SAN
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm text-text">{c.agency}</div>
                    <div className="text-[10px] text-text-dim truncate max-w-[180px]">
                      {agencyByCode(c.agency).name}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-text-muted">{c.ca}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border',
                        c.type === 'Internal'
                          ? 'bg-accent/5 text-accent border-accent/30'
                          : 'bg-text-muted/5 text-text-muted border-border-strong',
                      )}
                    >
                      {c.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-text-muted">
                    {formatDate(c.issuedAt)}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-text-muted">
                    {formatDate(c.expiresAt)}
                  </td>
                  <td
                    className={cn(
                      'px-4 py-3 text-sm font-mono text-right tabular-nums',
                      dl === null
                        ? 'text-text-dim'
                        : dl < 0
                          ? 'text-status-danger font-semibold'
                          : dl <= 30
                            ? 'text-status-warn font-semibold'
                            : 'text-text',
                    )}
                  >
                    {dl === null ? '—' : dl}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-0.5">
                      <Link
                        to={`/certificates/${c.id}`}
                        className="p-1.5 text-text-muted hover:text-accent rounded"
                        title="View"
                      >
                        <Eye size={14} />
                      </Link>
                      <button
                        className="p-1.5 text-text-muted hover:text-accent rounded"
                        title="Download bundle"
                      >
                        <Download size={14} />
                      </button>
                      {dl !== null && dl <= 60 && c.status !== 'REVOKED' && (
                        <button
                          onClick={() => renewMutation.mutate(c.id)}
                          disabled={renewMutation.isPending}
                          className="p-1.5 text-text-muted hover:text-accent rounded disabled:opacity-50"
                          title="Renew now · no form"
                          data-autopilot={`renew-row-${c.id}`}
                        >
                          <RefreshCw size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Th({
  children,
  sortKey,
  current,
  dir,
  onClick,
  align = 'left',
}: {
  children: React.ReactNode
  sortKey: SortKey | null
  current?: SortKey
  dir?: SortDir
  onClick?: (k: SortKey) => void
  align?: 'left' | 'right'
}) {
  const isActive = sortKey !== null && current === sortKey
  const Icon = !sortKey
    ? null
    : isActive
      ? dir === 'asc'
        ? ChevronUp
        : ChevronDown
      : ChevronsUpDown
  return (
    <th
      scope="col"
      className={cn(
        'px-4 py-2.5 text-[10px] font-semibold tracking-wider uppercase text-text-muted',
        align === 'right' ? 'text-right' : 'text-left',
      )}
    >
      {sortKey ? (
        <button
          onClick={() => onClick?.(sortKey)}
          className={cn(
            'inline-flex items-center gap-1 hover:text-text',
            isActive && 'text-accent',
            align === 'right' && 'ml-auto',
          )}
        >
          {children}
          {Icon && <Icon size={11} strokeWidth={2.5} />}
        </button>
      ) : (
        children
      )}
    </th>
  )
}
