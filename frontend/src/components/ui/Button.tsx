import type { ComponentPropsWithRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../utils/cn'
import { Spinner } from './Spinner'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md'

/*
 * Record<ButtonVariant, string> means "an object with exactly one string for
 * every variant". Add a variant to the union above and TypeScript makes you
 * add its classes here too.
 */
const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus-visible:outline-brand-600',
  secondary:
    'bg-white text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus-visible:outline-brand-600',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-brand-600',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:outline-red-600',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
}

/*
 * ComponentPropsWithRef<'button'> = every prop a native <button> accepts
 * (onClick, disabled, type, aria-*, and `ref`). Extending it means <Button>
 * works anywhere a <button> would, and we only add what's new.
 */
export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Shows a spinner and disables the button, e.g. while a form submits. */
  isLoading?: boolean
  /** An icon *component* (not an element): pass `icon={Plus}`, not `icon={<Plus />}`. */
  icon?: LucideIcon
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon: Icon, // renamed: a component must start with a capital letter to be used in JSX
  type = 'button', // the HTML default is "submit", a common source of accidental form submits
  disabled,
  className,
  children,
  ...rest // everything else (onClick, aria-label, ref...) is passed straight through
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-60',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
    >
      {isLoading ? <Spinner size="sm" /> : Icon && <Icon className="size-4" aria-hidden="true" />}
      {children}
    </button>
  )
}
