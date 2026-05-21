import { cn } from '../../lib/cn'
import type { ReactNode } from 'react'

interface FormFieldProps {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="text-[10px] font-semibold text-text-muted uppercase tracking-wider"
      >
        {label}
        {required && <span className="text-status-danger ml-1">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-status-danger text-xs">{error}</p>
      ) : hint ? (
        <p className="text-text-dim text-xs">{hint}</p>
      ) : null}
    </div>
  )
}
