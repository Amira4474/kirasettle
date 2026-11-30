import { LoaderCircle } from 'lucide-react'
import { cn } from '../../utils/cn'

type SpinnerSize = 'sm' | 'md' | 'lg'

const sizeClasses: Record<SpinnerSize, string> = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-8',
}

interface SpinnerProps {
  size?: SpinnerSize
  /** Text for screen readers. Omit when nearby text already says what's loading. */
  label?: string
  className?: string
}

export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  const icon = <LoaderCircle className={cn('animate-spin', sizeClasses[size], className)} aria-hidden="true" />

  if (!label) return icon

  return (
    <span role="status" className="inline-flex">
      {icon}
      <span className="sr-only">{label}</span>
    </span>
  )
}
