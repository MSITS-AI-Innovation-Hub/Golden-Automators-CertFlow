import { cn } from '../../lib/cn'

interface BedrockIconProps {
  size?: number
  className?: string
  mono?: boolean
}

export function BedrockIcon({
  size = 16,
  className,
  mono = true,
}: BedrockIconProps) {
  return (
    <img
      src="/bedrock-logo.png"
      alt=""
      aria-hidden
      style={{ width: size, height: size }}
      className={cn('object-contain', mono && 'logo-dark-invert', className)}
    />
  )
}
