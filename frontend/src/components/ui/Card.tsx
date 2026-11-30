import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface CardProps {
  title?: string
  description?: string
  /** Buttons or links shown at the right of the header. */
  actions?: ReactNode
  /**
   * `children` is whatever is written between <Card> and </Card>.
   * ReactNode accepts anything React can render: elements, strings, numbers, null...
   * This is "composition": Card controls the frame, the caller controls the content.
   */
  children: ReactNode
  className?: string
}

export function Card({ title, description, actions, children, className }: CardProps) {
  const hasHeader = Boolean(title || description || actions)

  return (
    <section className={cn('rounded-xl border border-slate-200 bg-white shadow-sm', className)}>
      {hasHeader && (
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="px-5 py-4">{children}</div>
    </section>
  )
}
