import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'icon'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

const base =
  'inline-flex items-center justify-center gap-2 font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-50 disabled:cursor-not-allowed'

const sizes: Record<ButtonSize, string> = {
  sm: 'text-xs px-3 py-1.5 rounded h-8',
  md: 'text-sm px-4 py-2 rounded h-9',
  lg: 'text-sm px-5 py-2.5 rounded-md h-10',
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-hover shadow-xs',
  secondary:
    'bg-bg-card border border-border text-text hover:border-accent/60 hover:bg-accent-soft/40',
  danger:
    'bg-status-danger/10 text-status-danger border border-status-danger/30 hover:bg-status-danger/20',
  ghost: 'bg-transparent text-text-muted hover:text-text hover:bg-bg-subtle',
  icon: 'p-1.5 text-text-muted hover:text-accent hover:bg-bg-subtle bg-transparent rounded h-8 w-8',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...rest }, ref) => {
    return (
      <button
        ref={ref}
        {...rest}
        className={cn(
          base,
          variant !== 'icon' && sizes[size],
          variants[variant],
          className,
        )}
      />
    )
  },
)
Button.displayName = 'Button'
