import { useId, type ComponentPropsWithRef } from 'react'
import { cn } from '../../utils/cn'

export interface InputProps extends ComponentPropsWithRef<'input'> {
  label: string
  /** Validation message. When set, the field is styled and announced as invalid. */
  error?: string
  /** Helper text shown under the field. */
  hint?: string
}

/**
 * A labelled text input with optional hint and error text.
 *
 * In React 19, `ref` is a normal prop, so no forwardRef() wrapper is needed.
 * That matters in Milestone 4: React Hook Form's register() passes a ref.
 */
export function Input({ label, error, hint, id, className, ...rest }: InputProps) {
  // useId() returns an ID that is unique per component instance and stable
  // across re-renders, so the <label> can point at this exact <input>.
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`

  // aria-describedby makes screen readers read the hint/error with the field.
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        {...rest}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'mt-1.5 block h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 shadow-sm',
          'placeholder:text-slate-400 focus:outline-none focus:ring-2',
          'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
            : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500/20',
        )}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
