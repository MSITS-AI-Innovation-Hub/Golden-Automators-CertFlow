import { cn } from '../../lib/cn'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'bg-border/60 animate-pulse rounded',
        className,
      )}
    />
  )
}
