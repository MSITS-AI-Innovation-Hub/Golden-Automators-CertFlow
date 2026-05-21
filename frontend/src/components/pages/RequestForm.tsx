import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Plus,
  Sparkles,
  Wand2,
  X,
  Zap,
} from 'lucide-react'
import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'
import { FormField } from '../ui/FormField'
import { Input, Select, Textarea } from '../ui/Input'
import { AGENCIES } from '../../mocks/seed'
import {
  createRequest,
  getCurrentIdentity,
  inferRequestDefaults,
} from '../../mocks/api'
import { usePageContext } from '../../hooks/usePageContext'
import { cn } from '../../lib/cn'

const schema = z.object({
  domain: z
    .string()
    .min(3, 'Domain is required')
    .regex(
      /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i,
      'Enter a valid fully-qualified domain (e.g. portal.dfa.ms.gov)',
    ),
  agency: z.enum(['MDA', 'DFA', 'MDOT', 'ITS', 'MDE', 'MSMD', 'DPS', 'MDHS', 'AOC', 'MSVB']),
  serverType: z.enum(['IIS', 'Apache', 'Nginx', 'F5', 'Other']),
  certType: z.enum(['External', 'Internal']),
  contactEmail: z.string().email('Enter a valid email address'),
  justification: z
    .string()
    .min(20, 'Please provide at least a sentence of justification (20+ chars)'),
})

type FormValues = z.infer<typeof schema>

export function RequestForm() {
  usePageContext({ page: 'RequestForm' })
  const navigate = useNavigate()
  const identity = getCurrentIdentity()
  const initialDefaults = inferRequestDefaults('', identity)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      agency: initialDefaults.agency,
      contactEmail: initialDefaults.contactEmail,
      serverType: initialDefaults.serverType,
      certType: initialDefaults.certType,
    },
  })

  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [targets, setTargets] = useState<string[]>([])
  const [targetInput, setTargetInput] = useState('')
  const [autoDetected, setAutoDetected] = useState(false)

  const domain = watch('domain') ?? ''
  const agency = watch('agency')
  const contactEmail = watch('contactEmail')
  const serverType = watch('serverType')
  const certType = watch('certType')

  // Keep inferred fields in sync with domain typing, unless user has overridden (advanced toggled)
  const applyInference = () => {
    if (!domain) return
    const inferred = inferRequestDefaults(domain, identity)
    setValue('serverType', inferred.serverType, { shouldValidate: true })
    setValue('certType', inferred.certType, { shouldValidate: true })
    setAutoDetected(true)
  }

  const addTarget = () => {
    const t = targetInput.trim()
    if (!t) return
    if (!targets.includes(t)) setTargets([...targets, t])
    setTargetInput('')
  }

  const mutation = useMutation({
    mutationFn: createRequest,
    onSuccess: (req) => {
      toast.success('Request submitted', {
        description: `Tracking ID ${req.trackingId}`,
      })
      navigate(`/request/confirmation/${req.trackingId}`)
    },
    onError: () => toast.error('Could not submit request. Try again.'),
  })

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text mb-3"
        >
          <ArrowLeft size={12} /> Back
        </button>
        <h1 className="text-2xl font-semibold text-text tracking-tight">
          New Certificate Request
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Two fields. CertFlow auto-fills the rest from your identity and the
          domain — edit anything under Advanced.
        </p>
      </div>

      {/* Smart identity banner */}
      <div className="flex items-center gap-3 px-4 py-2.5 bg-accent-soft/40 border border-accent/30 rounded-md text-xs">
        <Sparkles size={14} className="text-accent shrink-0" />
        <span className="text-text-muted">
          Signed in as{' '}
          <span className="font-mono text-text">{identity.email}</span> ·
          agency{' '}
          <span className="font-mono text-text">{identity.agency}</span> ·{' '}
          these auto-fill as sensible defaults.
        </span>
      </div>

      <form onSubmit={handleSubmit((v) => mutation.mutate({ ...v, targets }))}>
        <Card>
          <CardHeader>
            <CardTitle>Request Details</CardTitle>
            <span className="text-[10px] font-mono text-text-dim">
              2 required + 1 optional
            </span>
          </CardHeader>
          <CardBody className="space-y-5">
            <FormField
              label="Domain / Common Name"
              htmlFor="domain"
              error={errors.domain?.message}
              required
              hint="The fully-qualified hostname the certificate will secure. CertFlow will auto-detect cert type and server type from this."
            >
              <div className="flex gap-2">
                <Input
                  id="domain"
                  placeholder="portal.dfa.ms.gov"
                  className="font-mono"
                  {...register('domain', {
                    onBlur: () => {
                      if (!advancedOpen) applyInference()
                    },
                  })}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={applyInference}
                  disabled={!domain}
                  title="Infer server + cert type from domain"
                  className="gap-1.5 shrink-0"
                >
                  <Wand2 size={13} />
                  Auto-detect
                </Button>
              </div>
              {autoDetected && !advancedOpen && (
                <div className="mt-2 flex items-center gap-1.5 text-[10px] font-mono text-accent">
                  <Zap size={10} />
                  Detected · {serverType} · {certType}
                </div>
              )}
            </FormField>

            <FormField
              label="Justification"
              htmlFor="justification"
              error={errors.justification?.message}
              required
              hint="Required for audit · briefly describe the purpose of this certificate."
            >
              <Textarea
                id="justification"
                placeholder="Internal case management portal migration to new server MS-DPS-CMS-02…"
                {...register('justification')}
              />
            </FormField>

            <FormField
              label="Install targets"
              htmlFor="targets"
              hint="Optional · FQDNs of servers to install this cert on. If empty, we'll use the domain itself."
            >
              <div className="flex gap-2">
                <Input
                  id="targets"
                  placeholder="www.mississippi.org"
                  className="font-mono"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addTarget()
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={addTarget}
                  disabled={!targetInput.trim()}
                  className="gap-1.5 shrink-0"
                >
                  <Plus size={13} />
                  Add
                </Button>
              </div>
              {targets.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {targets.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-text bg-bg border border-border rounded px-2 py-0.5"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() => setTargets(targets.filter((x) => x !== t))}
                        className="text-text-dim hover:text-status-danger"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </FormField>

            {/* Advanced disclosure */}
            <div className="border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setAdvancedOpen((s) => !s)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-text uppercase tracking-wider"
              >
                {advancedOpen ? (
                  <ChevronDown size={13} />
                ) : (
                  <ChevronRight size={13} />
                )}
                Advanced · override auto-filled fields
              </button>

              <div
                className={cn(
                  'grid transition-all duration-200',
                  advancedOpen
                    ? 'grid-rows-[1fr] mt-4 opacity-100'
                    : 'grid-rows-[0fr] mt-0 opacity-0',
                )}
              >
                <div className="overflow-hidden">
                  <div className="space-y-5 pt-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <FormField
                        label="Agency"
                        htmlFor="agency"
                        error={errors.agency?.message}
                        hint={
                          agency === identity.agency
                            ? 'Auto-filled from your identity'
                            : undefined
                        }
                      >
                        <Select id="agency" {...register('agency')}>
                          {AGENCIES.map((a) => (
                            <option key={a.code} value={a.code}>
                              {a.code} — {a.name}
                            </option>
                          ))}
                        </Select>
                      </FormField>

                      <FormField
                        label="Contact Email"
                        htmlFor="contactEmail"
                        error={errors.contactEmail?.message}
                        hint={
                          contactEmail === identity.email
                            ? 'Auto-filled from your identity'
                            : undefined
                        }
                      >
                        <Input
                          id="contactEmail"
                          type="email"
                          placeholder="you@agency.ms.gov"
                          {...register('contactEmail')}
                        />
                      </FormField>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <FormField
                        label="Server Type"
                        htmlFor="serverType"
                        error={errors.serverType?.message}
                        hint="Auto-detected from domain"
                      >
                        <Select id="serverType" {...register('serverType')}>
                          <option value="IIS">IIS (Windows)</option>
                          <option value="Apache">Apache</option>
                          <option value="Nginx">Nginx</option>
                          <option value="F5">F5</option>
                          <option value="Other">Other</option>
                        </Select>
                      </FormField>

                      <FormField
                        label="Certificate Type"
                        htmlFor="certType"
                        error={errors.certType?.message}
                        hint="Inferred from domain pattern"
                      >
                        <Select id="certType" {...register('certType')}>
                          <option value="Internal">Internal (non-public)</option>
                          <option value="External">External (public-facing)</option>
                        </Select>
                      </FormField>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardBody>
          <div className="px-5 py-4 border-t border-border flex items-center justify-between gap-3">
            <div className="text-[11px] text-text-dim">
              Automated pipeline runs in ~8 seconds. For renewals, click the
              Renew icon on the cert row — no form needed.
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => navigate(-1)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Submitting…' : 'Submit Request'}
              </Button>
            </div>
          </div>
        </Card>
      </form>
    </div>
  )
}
