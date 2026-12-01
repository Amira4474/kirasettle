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
}

/** A labelled native <select>: accessible and keyboard-friendly by default. */
export function Select({ label, options, hideLabel = false, id, className, ...rest }: SelectProps) {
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
        className={cn(
          'block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm',
          'focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20',
          !hideLabel && 'mt-1.5',
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
