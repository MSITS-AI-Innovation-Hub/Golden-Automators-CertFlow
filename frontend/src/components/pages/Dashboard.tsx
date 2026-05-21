import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Shield,
  AlertTriangle,
  Zap,
  ShieldX,
  Plus,
  Play,
} from 'lucide-react'
import { Card, CardBody } from '../ui/Card'
import { StatCard } from '../ui/StatCard'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import { BedrockIcon } from '../ui/BedrockIcon'
import { CertTable } from '../CertTable'
import { listCertificates, getDashboardSummary } from '../../mocks/api'
import { AGENCIES } from '../../mocks/seed'
import { usePageContext } from '../../hooks/usePageContext'
import { useAutopilotStore } from '../../store/autopilot'
import { AUTOPILOT_SCRIPT } from '../../mocks/autopilot-script'

const AGENCY_COUNT = AGENCIES.length

const RISK_SUMMARY = `The automated pipeline issued 12 certs in the last 24 hours · **3 self-healed after transient failures** (DNS propagation delay x2, CA 502 x1) via auto-retry · median end-to-end: **72 seconds**. 3 requests are currently in the **exception queue**: \`portal.dfa.ms.gov\` is auto-retrying (attempt 2/5 after DNS propagation delay), \`records.mde.k12.ms.us\` hit a CAA mismatch and has a one-click DigiCert failover available, and \`*.internal.dps.ms.gov\` requires GRC approval for a wildcard CN. 3 certificates expire within 14 days and are queued for auto-renewal.`

export function Dashboard() {
  usePageContext({ page: 'Dashboard' })
  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['summary'],
    queryFn: getDashboardSummary,
  })
  const { data: certs, isLoading: loadingCerts } = useQuery({
    queryKey: ['certs'],
    queryFn: listCertificates,
  })
  const startAutopilot = useAutopilotStore((s) => s.start)
  const autopilotStatus = useAutopilotStore((s) => s.status)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-text tracking-tight">
            Certificate Inventory
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Live PKI lifecycle state across all Mississippi state agencies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            className="gap-1.5"
            onClick={() => startAutopilot(AUTOPILOT_SCRIPT)}
            disabled={autopilotStatus === 'running'}
            title="Play a scripted end-to-end tour of the automation"
          >
            <Play size={13} className="text-accent fill-accent" />
            {autopilotStatus === 'running' ? 'Demo running…' : 'Autopilot Demo'}
          </Button>
          <Link to="/request/new">
            <Button className="gap-1.5">
              <Plus size={14} />
              New Request
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loadingSummary || !summary ? (
          <>
            <Skeleton className="h-[108px]" />
            <Skeleton className="h-[108px]" />
            <Skeleton className="h-[108px]" />
            <Skeleton className="h-[108px]" />
          </>
        ) : (
          <>
            <StatCard
              label="Total Certificates"
              value={summary.total}
              icon={Shield}
              hint={`pilot · ${AGENCY_COUNT} of 150 MS agencies`}
            />
            <StatCard
              label="Automation Rate"
              value={`${summary.automationRatePct}%`}
              icon={Zap}
              accent="success"
              hint={`${summary.autoIssued} auto · ${summary.selfHealed} self-healed · ${summary.exceptions} manual`}
            />
            <StatCard
              label="Expiring in 30 Days"
              value={summary.expiring30}
              icon={AlertTriangle}
              accent="warn"
              hint="Queued for auto-renewal"
            />
            <StatCard
              label="Expired"
              value={summary.expired}
              icon={ShieldX}
              accent="danger"
              hint="Immediate attention"
            />
          </>
        )}
      </div>

      <AIRiskSummary text={RISK_SUMMARY} />

      {loadingCerts || !certs ? (
        <Card>
          <CardBody>
            <Skeleton className="h-10 mb-3" />
            <Skeleton className="h-10 mb-3" />
            <Skeleton className="h-10 mb-3" />
            <Skeleton className="h-10" />
          </CardBody>
        </Card>
      ) : (
        <CertTable certs={certs} />
      )}
    </div>
  )
}

function AIRiskSummary({ text }: { text: string }) {
  const [displayed, setDisplayed] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    let i = 0
    setDisplayed('')
    setDone(false)
    const id = window.setInterval(() => {
      i += 3
      if (i >= text.length) {
        setDisplayed(text)
        setDone(true)
        window.clearInterval(id)
      } else {
        setDisplayed(text.slice(0, i))
      }
    }, 18)
    return () => window.clearInterval(id)
  }, [text])

  return (
    <Card accent className="relative overflow-hidden">
      <div className="absolute top-3 right-4 flex items-center gap-1.5 text-[10px] font-semibold tracking-widest uppercase text-text-dim">
        <BedrockIcon size={12} />
        Powered by AWS Bedrock
      </div>
      <div className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded bg-bg-subtle border border-border flex items-center justify-center">
            <BedrockIcon size={14} />
          </div>
          <div className="text-xs font-semibold text-text uppercase tracking-wider">
            AI Risk Summary
          </div>
        </div>
        <div className="text-[14px] leading-relaxed text-text pr-8">
          {renderInline(displayed)}
          {!done && (
            <span className="inline-block w-1.5 h-4 bg-accent align-middle ml-0.5 animate-blink" />
          )}
        </div>
      </div>
    </Card>
  )
}

function renderInline(text: string): React.ReactNode {
  const nodes: React.ReactNode[] = []
  let remaining = text
  let key = 0
  while (remaining.length) {
    const bold = /\*\*([^*]+)\*\*/.exec(remaining)
    const code = /`([^`]+)`/.exec(remaining)
    const next =
      bold && code
        ? bold.index < code.index
          ? { match: bold, tag: 'b' as const }
          : { match: code, tag: 'c' as const }
        : bold
          ? { match: bold, tag: 'b' as const }
          : code
            ? { match: code, tag: 'c' as const }
            : null
    if (!next) {
      nodes.push(remaining)
      break
    }
    if (next.match.index > 0) nodes.push(remaining.slice(0, next.match.index))
    nodes.push(
      next.tag === 'b' ? (
        <strong key={key++} className="font-semibold text-text">
          {next.match[1]}
        </strong>
      ) : (
        <code
          key={key++}
          className="font-mono text-[12px] px-1 py-0.5 rounded bg-bg border border-border text-accent"
        >
          {next.match[1]}
        </code>
      ),
    )
    remaining = remaining.slice(next.match.index + next.match[0].length)
  }
  return nodes
}
