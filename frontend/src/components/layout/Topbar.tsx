import type { ReactNode } from 'react'
import { Menu } from 'lucide-react'
import { Badge, type BadgeTone } from '../ui/Badge'
import { SIDEBAR_ID } from './Sidebar'

interface TopbarProps {
  isSidebarOpen: boolean
  onMenuClick: () => void
  /** Shows where the user is, e.g. "Platform" or the tenant's subdomain. */
  contextLabel: string
  contextTone: BadgeTone
  /** Right-hand side, e.g. the signed-in user's menu. A "slot" prop: the caller decides what goes there. */
  userMenu?: ReactNode
}

export function Topbar({ isSidebarOpen, onMenuClick, contextLabel, contextTone, userMenu }: TopbarProps) {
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
      <span className="text-xs text-slate-500" title="KiraSettle version">
        v{__APP_VERSION__}
      </span>

      <div className="ml-auto">{userMenu}</div>
    </header>
  )
}
