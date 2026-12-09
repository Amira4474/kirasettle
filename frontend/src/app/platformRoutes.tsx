import { Outlet, type RouteObject } from 'react-router'
import { ArrowLeft, Building2, DatabaseZap, LayoutDashboard, ScrollText, ShieldCheck } from 'lucide-react'
import type { NavSection } from '../components/layout/types'
import { buildHomeUrl } from './appContext'
import { NotFoundPage } from '../components/shared/NotFoundPage'
import { PageErrorState } from '../components/shared/PageErrorState'
import { RouteErrorPage } from '../components/shared/RouteErrorPage'
import { AuthProvider } from '../features/auth/AuthProvider'
import { LoginPage } from '../features/auth/LoginPage'
import { RequireAuth } from '../features/auth/RequireAuth'
import { PlatformLayout } from '../features/platform/PlatformLayout'
import { AdminsPage } from '../features/platform/admins/AdminsPage'
import { AuditLogPage } from '../features/platform/audit/AuditLogPage'
import { MigrationsPage } from '../features/platform/migrations/MigrationsPage'
import { PlatformOverviewPage } from '../features/platform/PlatformOverviewPage'
import { TenantDetailPage } from '../features/platform/tenants/TenantDetailPage'
import { TenantsPage } from '../features/platform/tenants/TenantsPage'

/** Sidebar for admin.localhost: data, not JSX, so it's easy to read and filter. */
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
    items: [
      { label: 'Platform admins', to: '/admins', icon: ShieldCheck },
      { label: 'Audit log', to: '/audit-log', icon: ScrollText },
    ],
  },
]

/**
 * Route tree for the platform console.
 *
 *   AuthProvider (platform)          ← who is signed in, for everything below
 *   ├─ /login                        ← public
 *   └─ RequireAuth → PlatformLayout  ← a "pathless" layout route: no `path`,
 *      ├─ /  (index)                    it only wraps its children
 *      ├─ /tenants, /tenants/:tenantId, /migrations, /admins, /audit-log
 *      └─ *  not found
 */
export function createPlatformRoutes(centralDomain: string): RouteObject[] {
  return [
    {
      path: '/',
      element: (
        <AuthProvider area="platform">
          <Outlet />
        </AuthProvider>
      ),
      errorElement: <RouteErrorPage />,
      children: [
        {
          path: 'login',
          element: (
            <LoginPage
              title="Platform console"
              subtitle="For KiraSettle staff only."
              footer={
                <a
                  href={buildHomeUrl(centralDomain, window.location)}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Back to KiraSettle website
                </a>
              }
            />
          ),
        },
        {
          element: (
            <RequireAuth>
              <PlatformLayout navigation={platformNavigation} />
            </RequireAuth>
          ),
          children: [
            {
              errorElement: <PageErrorState />, // page crashes stay inside the layout
              children: [
                { index: true, element: <PlatformOverviewPage /> },
                { path: 'tenants', element: <TenantsPage /> },
                // ":tenantId" is a URL parameter, read with useParams() in the page.
                { path: 'tenants/:tenantId', element: <TenantDetailPage /> },
                { path: 'migrations', element: <MigrationsPage /> },
                { path: 'admins', element: <AdminsPage /> },
                { path: 'audit-log', element: <AuditLogPage /> },
                { path: '*', element: <NotFoundPage /> },
              ],
            },
          ],
        },
      ],
    },
  ]
}
