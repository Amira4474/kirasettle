import { useEffect, useState, type ReactNode } from 'react'
import { Outlet } from 'react-router'
import type { BadgeTone } from '../ui/Badge'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import type { NavSection } from './types'

interface AppLayoutProps {
  navigation: NavSection[]
  brandSubtitle: string
  contextLabel: string
  contextTone: BadgeTone
  userMenu?: ReactNode
}

/**
 * The page frame shared by the platform console and the tenant app:
 * sidebar + top bar + the current page.
 *
 * <Outlet /> is where React Router renders the matched child route. The layout
 * stays mounted while you navigate, and only the Outlet's content changes.
 */
export function AppLayout({ navigation, brandSubtitle, contextLabel, contextTone, userMenu }: AppLayoutProps) {
  // Mobile sidebar visibility. It lives here, in the closest common parent of
  // Sidebar (which shows it) and Topbar (whose button opens it).
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  // Close the mobile sidebar with the Escape key. We only listen while it is
  // open, and the cleanup removes the listener again, so no listeners pile up.
  useEffect(() => {
    if (!isSidebarOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsSidebarOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isSidebarOpen]) // re-run whenever isSidebarOpen changes

  return (
    <div className="min-h-screen">
      <Sidebar
        sections={navigation}
        brandSubtitle={brandSubtitle}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Dimmed backdrop behind the open sidebar on small screens; clicking it closes the sidebar. */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          aria-hidden="true"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className="lg:pl-64">
        <Topbar
          isSidebarOpen={isSidebarOpen}
          onMenuClick={() => setIsSidebarOpen(true)}
          contextLabel={contextLabel}
          contextTone={contextTone}
          userMenu={userMenu}
        />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
