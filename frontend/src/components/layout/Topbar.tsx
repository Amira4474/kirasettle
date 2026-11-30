import { Menu } from 'lucide-react'
import { Badge, type BadgeTone } from '../ui/Badge'
import { SIDEBAR_ID } from './Sidebar'

interface TopbarProps {
  isSidebarOpen: boolean
  onMenuClick: () => void
  /** Shows where the user is, e.g. "Platform" or the tenant's subdomain. */
  contextLabel: string
  contextTone: BadgeTone
}

export function Topbar({ isSidebarOpen, onMenuClick, contextLabel, contextTone }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        aria-label="Open navigation"
        aria-controls={SIDEBAR_ID}
        aria-expanded={isSidebarOpen}
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      <Badge tone={contextTone}>{contextLabel}</Badge>

      {/* The signed-in user's menu goes here in Milestone 4 (authentication). */}
      <div className="ml-auto flex items-center gap-3">
        <div className="flex size-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
          <span aria-hidden="true">?</span>
          <span className="sr-only">Not signed in</span>
        </div>
      </div>
    </header>
  )
}
