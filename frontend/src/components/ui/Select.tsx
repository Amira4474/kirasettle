import { useId, type ComponentPropsWithRef } from 'react'
import { cn } from '../../utils/cn'

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps extends ComponentPropsWithRef<'select'> {
  label: string
  options: readonly SelectOption[]
  /** Visually hide the label (it is still read by screen readers). */
  hideLabel?: boolean
  /** Validation message, announced with the field (same as Input). */
  error?: string
}

/** A labelled native <select>: accessible and keyboard-friendly by default. */
export function Select({ label, options, hideLabel = false, error, id, className, ...rest }: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId

  return (
    <div className={className}>
      <label htmlFor={selectId} className={cn('block text-sm font-medium text-slate-700', hideLabel && 'sr-only')}>
        {label}
      </label>
      <select
        {...rest}
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${selectId}-error` : undefined}
        className={cn(
          'block h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 shadow-sm',
          'focus:outline-none focus:ring-2',
          error ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500/20',
          !hideLabel && 'mt-1.5',
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${selectId}-error`} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
