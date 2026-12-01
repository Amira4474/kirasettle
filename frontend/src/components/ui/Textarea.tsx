import { useId, type ComponentPropsWithRef } from 'react'
import { cn } from '../../utils/cn'

interface TextareaProps extends ComponentPropsWithRef<'textarea'> {
  label: string
  error?: string
  hint?: string
}

/** Multi-line version of Input, with the same label/hint/error behaviour. */
export function Textarea({ label, error, hint, id, className, rows = 3, ...rest }: TextareaProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const describedBy = [hint && !error && `${fieldId}-hint`, error && `${fieldId}-error`].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <textarea
        {...rest}
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'mt-1.5 block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2',
          error ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500/20',
        )}
      />
      {hint && !error && <p id={`${fieldId}-hint`} className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      {error && <p id={`${fieldId}-error`} className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}
