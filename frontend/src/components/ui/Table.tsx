import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cn } from '../../utils/cn'

/*
 * Thin styled wrappers around the native table elements. A real <table> keeps
 * screen-reader navigation (row/column headers) working, unlike div grids.
 */

export function Table({ children, label }: { children: ReactNode; label: string }) {
  return (
    // Wide tables scroll sideways on small screens instead of breaking the layout.
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table aria-label={label} className="min-w-full divide-y divide-slate-200 text-sm">
        {children}
      </table>
    </div>
  )
}

export function Th({ className, ...props }: ComponentPropsWithoutRef<'th'>) {
  return (
    <th
      scope="col"
      className={cn('whitespace-nowrap bg-slate-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500', className)}
      {...props}
    />
  )
}

export function Td({ className, ...props }: ComponentPropsWithoutRef<'td'>) {
  return <td className={cn('px-4 py-3 align-middle text-slate-700', className)} {...props} />
}
