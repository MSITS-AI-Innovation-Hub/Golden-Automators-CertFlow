import { usePageContext } from '../../hooks/usePageContext'
import { CertLogsView } from '../CertLogsView'
import { Card, CardBody } from '../ui/Card'
import { Activity, ShieldCheck } from 'lucide-react'

export function ActivityLog() {
  usePageContext({ page: 'ActivityLog' })

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-accent/40 bg-accent/5 text-accent">
            <Activity size={10} />
            Live tail available
          </span>
        </div>
        <h1 className="text-2xl font-semibold text-text tracking-tight">
          Activity Log
        </h1>
        <p className="text-sm text-text-muted mt-1 max-w-3xl">
          Every CertFlow action across every cert and agency, in reverse
          chronological order. Append-only · exportable · streamed to S3 Object
          Lock. This is what MDA operators keep open as the production
          daily-driver view.
        </p>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard
          label="Last 24h"
          value="47"
          hint="events"
        />
        <SummaryCard
          label="Auto-issued"
          value="12"
          hint="delivered"
          accent="success"
        />
        <SummaryCard
          label="Exceptions"
          value="3"
          hint="manual review"
          accent="warn"
        />
        <SummaryCard
          label="Retention"
          value="7y"
          hint="S3 Object Lock"
        />
      </div>

      <Card className="p-0">
        <CardBody>
          <CertLogsView showAgencyFilter liveTail maxHeight="600px" />
        </CardBody>
      </Card>
    </div>
  )
}

function SummaryCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string
  value: string
  hint: string
  accent?: 'success' | 'warn' | 'danger'
}) {
  const tintClass =
    accent === 'success'
      ? 'text-status-active'
      : accent === 'warn'
        ? 'text-status-warn'
        : accent === 'danger'
          ? 'text-status-danger'
          : 'text-text'
  return (
    <Card>
      <CardBody className="flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-accent/10 border border-accent/30 flex items-center justify-center shrink-0">
          <ShieldCheck size={14} className="text-accent" />
        </div>
        <div>
          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
            {label}
          </div>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className={`text-xl font-semibold tabular-nums ${tintClass}`}>
              {value}
            </span>
            <span className="text-[11px] text-text-dim">{hint}</span>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}
