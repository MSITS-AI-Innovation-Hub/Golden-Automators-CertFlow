import { cn } from '../../lib/cn'
import type { HTMLAttributes, ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  accent?: boolean
}

export function Card({ className, children, accent, ...rest }: CardProps) {
  return (
    <div
      {...rest}
      className={cn(
        'bg-bg-card border border-border rounded-lg shadow-xs',
        accent && 'border-l-2 border-l-accent',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'px-5 py-4 border-b border-border flex items-center justify-between',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function CardTitle({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <h3
      className={cn(
        'text-sm font-semibold text-text tracking-tight',
        className,
      )}
    >
      {children}
    </h3>
  )
}

export function CardBody({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return <div className={cn('p-5', className)}>{children}</div>
}
