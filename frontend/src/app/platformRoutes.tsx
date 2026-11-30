import type { RouteObject } from 'react-router'
import { Building2, DatabaseZap, LayoutDashboard, ScrollText } from 'lucide-react'
import { AppLayout } from '../components/layout/AppLayout'
import type { NavSection } from '../components/layout/types'
import { NotFoundPage } from '../components/shared/NotFoundPage'
import { PlaceholderPage } from '../components/shared/PlaceholderPage'
import { RouteErrorPage } from '../components/shared/RouteErrorPage'
import { PlatformOverviewPage } from '../features/platform/PlatformOverviewPage'

/** Sidebar for admin.localhost: data, not JSX, so it's easy to read and to filter by role later. */
export const platformNavigation: NavSection[] = [
  {
    items: [{ label: 'Overview', to: '/', icon: LayoutDashboard, end: true }],
  },
  {
    title: 'Tenants',
    items: [
      { label: 'Tenants', to: '/tenants', icon: Building2 },
      { label: 'Migrations', to: '/migrations', icon: DatabaseZap },
    ],
  },
  {
    title: 'System',
    items: [{ label: 'Audit log', to: '/audit-log', icon: ScrollText }],
  },
]

/**
 * Route tree for the platform console.
 *
 * Nested routes: the parent route renders AppLayout, and each child renders
 * inside AppLayout's <Outlet />. `index: true` is the child shown at the
 * parent's exact path ("/"). `path: '*'` catches any URL nothing else matched.
 */
export function createPlatformRoutes(): RouteObject[] {
  return [
    {
      path: '/',
      element: (
        <AppLayout
          navigation={platformNavigation}
          brandSubtitle="Platform Console"
          contextLabel="Platform"
          contextTone="brand"
        />
      ),
      errorElement: <RouteErrorPage />,
      children: [
        { index: true, element: <PlatformOverviewPage /> },
        {
          path: 'tenants',
          element: (
            <PlaceholderPage title="Tenants" description="Create, suspend and manage tenant shops." milestone="M5" />
          ),
        },
        {
          path: 'migrations',
          element: (
            <PlaceholderPage
              title="Migrations"
              description="Run tenant database migrations and review their results."
              milestone="M5"
            />
          ),
        },
        {
          path: 'audit-log',
          element: (
            <PlaceholderPage title="Audit log" description="Every action taken by platform admins." milestone="M5" />
          ),
        },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ]
}
