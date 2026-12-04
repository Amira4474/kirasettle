import { useEffect, type ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

/** The title row at the top of every page, so all pages line up the same way. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  // The browser tab title is the first thing a screen reader announces, and
  // what people see in their tabs and history.
  useEffect(() => {
    document.title = `${title} · KiraSettle`
  }, [title])

  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
