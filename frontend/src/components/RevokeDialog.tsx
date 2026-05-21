import { useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import type { Certificate } from '../types'
import { Button } from './ui/Button'
import { FormField } from './ui/FormField'
import { Select, Textarea } from './ui/Input'

export type RevokeReason =
  | 'key-compromise'
  | 'staff-departed'
  | 'domain-sunset'
  | 'ca-compromise'
  | 'other'

interface RevokeDialogProps {
  cert: Certificate
  onConfirm: (reason: RevokeReason, detail: string) => void
  onCancel: () => void
  busy?: boolean
}

const REASON_LABEL: Record<RevokeReason, string> = {
  'key-compromise': 'Private key compromised',
  'staff-departed': 'Responsible staff departed',
  'domain-sunset': 'Domain no longer in use',
  'ca-compromise': 'CA compromise / misissuance',
  other: 'Other (specify below)',
}

export function RevokeDialog({
  cert,
  onConfirm,
  onCancel,
  busy,
}: RevokeDialogProps) {
  const [reason, setReason] = useState<RevokeReason>('staff-departed')
  const [detail, setDetail] = useState('')

  const canConfirm = reason !== 'other' || detail.trim().length >= 10

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal
    >
      <div className="w-full max-w-lg mx-4 bg-bg-card border border-status-danger/40 rounded-xl shadow-sm overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded bg-status-danger/10 border border-status-danger/40 flex items-center justify-center shrink-0">
              <AlertTriangle size={18} className="text-status-danger" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text">
                Revoke certificate
              </h2>
              <p className="text-xs text-text-muted mt-0.5 font-mono">
                {cert.domain} · serial {cert.serial.slice(0, 17)}…
              </p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="w-8 h-8 rounded text-text-muted hover:text-text hover:bg-bg-subtle flex items-center justify-center"
            aria-label="Close"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="text-sm text-text-muted leading-relaxed">
            This revokes the cert on the CA side, updates the CRL, notifies
            downstream services, and marks the cert REVOKED in CertFlow's
            record. Services relying on this cert will receive browser TLS
            warnings until re-issued. This action is logged to the immutable
            audit trail.
          </div>

          <FormField label="Reason" htmlFor="revoke-reason" required>
            <Select
              id="revoke-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as RevokeReason)}
            >
              {Object.entries(REASON_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Detail"
            htmlFor="revoke-detail"
            required={reason === 'other'}
            hint="Logged to the immutable audit trail · visible to auditors."
          >
            <Textarea
              id="revoke-detail"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="e.g. Key rotation after staff departure on 2026-04-19…"
            />
          </FormField>
        </div>

        <div className="px-5 py-4 border-t border-border flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => onConfirm(reason, detail)}
            disabled={!canConfirm || busy}
          >
            {busy ? 'Revoking…' : 'Revoke certificate'}
          </Button>
        </div>
      </div>
    </div>
  )
}
