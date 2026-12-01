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
import { PlaceholderPage } from '../components/shared/PlaceholderPage'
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
import { SaleDetailPage } from '../features/sales/SaleDetailPage'
import { SalesPage } from '../features/sales/SalesPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { TenantGate } from '../features/tenant/TenantGate'
import { TenantLayout } from '../features/tenant/TenantLayout'
import { TenantLoginPage } from '../features/tenant/TenantLoginPage'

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

interface PlaceholderRoute {
  path: string
  title: string
  description: string
  milestone: string
  roles?: readonly UserRole[]
}

/** Pages that are placeholders for now. */
const placeholderPages: PlaceholderRoute[] = [
  { path: 'users', title: 'Users', description: 'Staff accounts and roles.', milestone: 'M11', roles: ADMIN_ONLY },
  { path: 'reports', title: 'Reports', description: 'Sales by day, product and category.', milestone: 'M11', roles: ADMIN_ONLY },
]

function placeholderRoute({ path, title, description, milestone, roles }: PlaceholderRoute): RouteObject {
  const page = <PlaceholderPage title={title} description={description} milestone={milestone} />
  return { path, element: roles ? <RequireRole roles={roles}>{page}</RequireRole> : page }
}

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
        { path: 'login', element: <TenantLoginPage /> },
        {
          element: (
            <RequireAuth>
              <TenantLayout navigation={tenantNavigation} />
            </RequireAuth>
          ),
          children: [
            { index: true, element: <DashboardPage /> },
            { path: 'pos', element: <PosPage /> },
            { path: 'sales', element: <SalesPage /> },
            { path: 'sales/:saleId', element: <SaleDetailPage /> },
            { path: 'customers', element: <CustomersPage /> },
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
            ...placeholderPages.map(placeholderRoute),
            { path: '*', element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ]
}
