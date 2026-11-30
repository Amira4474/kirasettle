import type { RouteObject } from 'react-router'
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
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { TenantGate } from '../features/tenant/TenantGate'
import { TenantLayout } from '../features/tenant/TenantLayout'

/** Sidebar for {tenant}.localhost. Role-based filtering (admin vs cashier) comes in Milestone 4. */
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
      { label: 'Users', to: '/users', icon: UserCog },
    ],
  },
  {
    title: 'Insights',
    items: [
      { label: 'Reports', to: '/reports', icon: ChartColumn },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
]

/** Pages that are placeholders for now: [path, title, description, milestone]. */
const placeholderPages: Array<[path: string, title: string, description: string, milestone: string]> = [
  ['pos', 'Point of Sale', 'Scan or search products and complete a sale.', 'M9'],
  ['sales', 'Sales', 'Receipts, sale details and voids.', 'M10'],
  ['products', 'Products', 'Your product catalogue, prices and SKUs.', 'M7'],
  ['categories', 'Categories', 'Group products into categories.', 'M6'],
  ['inventory', 'Inventory', 'Stock levels, stock-in and adjustments.', 'M8'],
  ['customers', 'Customers', 'Customer records linked to sales.', 'M10'],
  ['users', 'Users', 'Staff accounts and roles.', 'M11'],
  ['reports', 'Reports', 'Sales by day, product and category.', 'M11'],
  ['settings', 'Settings', 'Business name, currency and receipt details.', 'M10'],
]

/**
 * Route tree for a tenant's shop. `tenantSlug` comes from the subdomain.
 *
 * TenantGate loads the shop from the API first. Only an existing, active shop
 * gets the layout and pages; otherwise TenantGate shows a full-page message.
 */
export function createTenantRoutes(tenantSlug: string, centralDomain: string): RouteObject[] {
  return [
    {
      path: '/',
      element: (
        <TenantGate tenantSlug={tenantSlug} centralDomain={centralDomain}>
          <TenantLayout navigation={tenantNavigation} />
        </TenantGate>
      ),
      errorElement: <RouteErrorPage />,
      children: [
        { index: true, element: <DashboardPage /> },
        ...placeholderPages.map(([path, title, description, milestone]) => ({
          path,
          element: <PlaceholderPage title={title} description={description} milestone={milestone} />,
        })),
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ]
}
