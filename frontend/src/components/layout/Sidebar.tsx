import { NavLink } from 'react-router'
import { X } from 'lucide-react'
import { cn } from '../../utils/cn'
import { Brand } from './Brand'
import type { NavSection } from './types'

export const SIDEBAR_ID = 'app-sidebar'

interface SidebarProps {
  sections: NavSection[]
  brandSubtitle: string
  /** Only affects small screens; on large screens the sidebar is always visible. */
  isOpen: boolean
  onClose: () => void
}

/**
 * Navigation sidebar. It doesn't own its open/closed state: AppLayout does,
 * because the Topbar's menu button also needs it ("lifting state up").
 */
export function Sidebar({ sections, brandSubtitle, isOpen, onClose }: SidebarProps) {
  return (
    <aside
      id={SIDEBAR_ID}
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform',
        // Small screens: slide in/out. `invisible` also removes the hidden links from keyboard Tab order.
        isOpen ? 'translate-x-0' : 'max-lg:invisible max-lg:-translate-x-full',
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <Brand subtitle={brandSubtitle} />
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Main" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {/*
         * Rendering a list: map() turns data into elements. Each element needs a
         * `key` that is unique among its siblings, so React can tell which item
         * is which when the list changes. Use a stable value, not the array index.
         */}
        {sections.map((section, sectionIndex) => (
          <div key={section.title ?? `section-${sectionIndex}`}>
            {section.title && (
              <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                {section.title}
              </p>
            )}
            <ul className="space-y-1">
              {section.items.map(({ label, to, icon: Icon, end }) => (
                <li key={to}>
                  {/*
                   * NavLink is a <Link> that knows whether it matches the current URL.
                   * Its className can be a function: React Router calls it with
                   * { isActive } and uses the returned string. It also sets
                   * aria-current="page" on the active link for screen readers.
                   */}
                  <NavLink
                    to={to}
                    end={end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                      )
                    }
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  )
}
