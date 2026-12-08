import { Outlet, type RouteObject } from 'react-router'
import {
  ChartColumn,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Tags,
  UserCog,
  Users,
  Warehouse,
} from 'lucide-react'
import type { NavSection } from '../components/layout/types'
import { NotFoundPage } from '../components/shared/NotFoundPage'
import { PageErrorState } from '../components/shared/PageErrorState'
import { RouteErrorPage } from '../components/shared/RouteErrorPage'
import { AuthProvider } from '../features/auth/AuthProvider'
import { RequireAuth } from '../features/auth/RequireAuth'
import { RequireRole } from '../features/auth/RequireRole'
import { CategoriesPage } from '../features/categories/CategoriesPage'
import { CustomersPage } from '../features/customers/CustomersPage'
import type { UserRole } from '../features/auth/types'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { InventoryLayout } from '../features/inventory/InventoryLayout'
import { MovementsPage } from '../features/inventory/MovementsPage'
import { StockLevelsPage } from '../features/inventory/StockLevelsPage'
import { ProductsPage } from '../features/products/ProductsPage'
import { PosPage } from '../features/pos/PosPage'
import { ReportsPage } from '../features/reports/ReportsPage'
import { SaleDetailPage } from '../features/sales/SaleDetailPage'
import { SalesPage } from '../features/sales/SalesPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { TenantGate } from '../features/tenant/TenantGate'
import { TenantLayout } from '../features/tenant/TenantLayout'
import { TenantLoginPage } from '../features/tenant/TenantLoginPage'
import { UsersPage } from '../features/users/UsersPage'

/** Pages only shop administrators may open (sidebar links and routes both use this). */
const ADMIN_ONLY: readonly UserRole[] = ['admin']

/** Sidebar for {tenant}.localhost. Links with `roles` are hidden from other roles. */
export const tenantNavigation: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
      { label: 'Point of Sale', to: '/pos', icon: ShoppingCart },
      { label: 'Sales', to: '/sales', icon: Receipt },
    ],
  },
  {
    title: 'Catalogue',
    items: [
      { label: 'Products', to: '/products', icon: Package },
      { label: 'Categories', to: '/categories', icon: Tags },
      { label: 'Inventory', to: '/inventory', icon: Warehouse },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Customers', to: '/customers', icon: Users },
      { label: 'Users', to: '/users', icon: UserCog, roles: ADMIN_ONLY },
    ],
  },
  {
    title: 'Insights',
    items: [
      { label: 'Reports', to: '/reports', icon: ChartColumn, roles: ADMIN_ONLY },
      { label: 'Settings', to: '/settings', icon: Settings, roles: ADMIN_ONLY },
    ],
  },
]

/**
 * Route tree for a tenant's shop. `tenantSlug` comes from the subdomain.
 *
 *   TenantGate                      ← shop exists and is active? (else a full-page message)
 *   └─ AuthProvider (tenant)        ← who is signed in
 *      ├─ /login                    ← public
 *      └─ RequireAuth → TenantLayout
 *         ├─ / (dashboard), /pos, /products, …
 *         ├─ /users, /reports, /settings   ← RequireRole: admins only
 *         └─ * not found
 */
export function createTenantRoutes(tenantSlug: string, centralDomain: string): RouteObject[] {
  return [
    {
      path: '/',
      element: (
        <TenantGate tenantSlug={tenantSlug} centralDomain={centralDomain}>
          <AuthProvider area="tenant">
            <Outlet />
          </AuthProvider>
        </TenantGate>
      ),
      errorElement: <RouteErrorPage />,
      children: [
        { path: 'login', element: <TenantLoginPage centralDomain={centralDomain} /> },
        {
          element: (
            <RequireAuth>
              <TenantLayout navigation={tenantNavigation} />
            </RequireAuth>
          ),
          children: [
            {
              // Pathless route with its own errorElement: a page that crashes
              // shows the error INSIDE the layout, and the sidebar keeps working.
              errorElement: <PageErrorState />,
              children: [
                { index: true, element: <DashboardPage /> },
                { path: 'pos', element: <PosPage /> },
                { path: 'sales', element: <SalesPage /> },
                { path: 'sales/:saleId', element: <SaleDetailPage /> },
                { path: 'customers', element: <CustomersPage /> },
                { path: 'reports', element: <RequireRole roles={ADMIN_ONLY}><ReportsPage /></RequireRole> },
                { path: 'users', element: <RequireRole roles={ADMIN_ONLY}><UsersPage /></RequireRole> },
                {
                  path: 'settings',
                  element: (
                    <RequireRole roles={ADMIN_ONLY}>
                      <SettingsPage />
                    </RequireRole>
                  ),
                },
                { path: 'categories', element: <CategoriesPage /> },
                { path: 'products', element: <ProductsPage /> },
                {
                  // Nested layout route: InventoryLayout renders the tabs, children render inside it.
                  path: 'inventory',
                  element: <InventoryLayout />,
                  children: [
                    { index: true, element: <StockLevelsPage /> },
                    { path: 'movements', element: <MovementsPage /> },
                  ],
                },
                { path: '*', element: <NotFoundPage /> },
              ],
            },
          ],
        },
      ],
    },
  ]
}
