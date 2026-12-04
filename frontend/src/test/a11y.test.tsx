import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { accessibilityViolations } from './axe'
import { acmeAdmin, acmeTenant, mockApi } from './mockApi'
import { platformContext, renderApp, tenantContext } from './renderApp'

const page = <T,>(data: T[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, from: 1, to: data.length } })
const product = {
  id: 7, sku: 'BEV-COLA-330', barcode: '9556001234567', name: 'Cola 330ml', description: null, price: '3.20', cost: '1.10',
  stock_quantity: 46, reorder_level: 12, is_low_stock: false, is_active: true, category: { id: 1, name: 'Drinks' }, created_at: '', updated_at: '',
}
const days = ['2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01']

/** A signed-in shop admin, with enough data for the main pages to render fully. */
function shopApi(routes: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: acmeAdmin } },
    '/api/v1/dashboard/summary': {
      body: {
        data: {
          scope: 'shop', timezone: 'Asia/Kuala_Lumpur',
          today: { transactions: 1, gross_sales: '3.20', discounts: '0.00', revenue: '3.20', items_sold: 1, average_sale: '3.20' },
          last_7_days: days.map((date) => ({ date, transactions: 0, items_sold: 0, revenue: '0.00' })),
          low_stock: { count: 0, products: [] }, recent_sales: [],
        },
      },
    },
    'GET /api/v1/products': { body: page([product]) },
    'GET /api/v1/categories': { body: page([{ id: 1, name: 'Drinks', slug: 'drinks', description: null, created_at: '', updated_at: '' }]) },
    '/api/v1/settings': { body: { data: { name: 'Acme Mart', currency: 'MYR', timezone: 'Asia/Kuala_Lumpur', receipt_header: null, receipt_footer: null } } },
    ...routes,
  })
}

describe('Accessibility (axe-core)', () => {
  it('login page', async () => {
    mockApi({ '/api/v1/tenant': { body: { data: acmeTenant } }, '/api/v1/auth/me': { status: 401, body: { message: 'Unauthenticated.' } } })
    renderApp(tenantContext, '/login')
    await screen.findByRole('heading', { name: 'Sign in to Acme Mart' })

    expect(await accessibilityViolations()).toEqual([])
  })

  it('dashboard', async () => {
    shopApi()
    renderApp(tenantContext, '/')
    await screen.findByText('Sales today')

    expect(await accessibilityViolations()).toEqual([])
  })

  it('products page and its form dialog', async () => {
    shopApi()
    renderApp(tenantContext, '/products')
    await screen.findByRole('table', { name: 'Products' })
    expect(await accessibilityViolations()).toEqual([])

    await userEvent.setup().click(screen.getByRole('button', { name: 'New product' }))
    await within(await screen.findByRole('dialog')).findByLabelText('Price')
    expect(await accessibilityViolations()).toEqual([])
  })

  it('point of sale and the payment dialog', async () => {
    shopApi()
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Add Cola 330ml' }))
    expect(await accessibilityViolations()).toEqual([])

    await user.click(screen.getByRole('button', { name: /^Pay / }))
    await screen.findByRole('dialog', { name: 'Payment' })
    expect(await accessibilityViolations()).toEqual([])
  })

  it('settings page', async () => {
    shopApi()
    renderApp(tenantContext, '/settings')
    await screen.findByLabelText('Shop name')

    expect(await accessibilityViolations()).toEqual([])
  })

  it('platform tenants page', async () => {
    mockApi({
      '/api/v1/platform/auth/me': { body: { data: { id: 1, name: 'Amira', email: 'staff@kirasettle.test', role: 'platform_admin' } } },
      '/api/v1/platform/tenants': {
        body: page([{ id: 'acme', name: 'Acme Mart', status: 'active', url: 'http://acme.localhost', database: 'tenant_acme', provisioning_error: null, created_at: '2026-12-01T00:00:00+00:00', updated_at: '' }]),
      },
    })
    renderApp(platformContext, '/tenants')
    await screen.findByRole('table', { name: 'Tenants' })

    expect(await accessibilityViolations()).toEqual([])
  })
})

describe('Keyboard and screen-reader support', () => {
  it('offers a skip link as the first stop of the Tab key', async () => {
    shopApi()
    renderApp(tenantContext, '/')
    await screen.findByText('Sales today')

    await userEvent.setup().tab()

    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute('href', '#main-content')
  })

  it('moves focus to the main content after navigating, and names the page in the tab title', async () => {
    shopApi()
    renderApp(tenantContext, '/')
    const user = userEvent.setup()
    await screen.findByText('Sales today')
    expect(document.title).toBe('Welcome back, Acme Owner · KiraSettle')

    await user.click(screen.getByRole('link', { name: 'Products' }))

    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
    await waitFor(() => expect(document.title).toBe('Products · KiraSettle'))
  })
})

describe('Error boundaries', () => {
  it('keeps the layout usable when a page crashes', async () => {
    // The API answers with data the dashboard doesn't expect: rendering it throws.
    shopApi({ '/api/v1/dashboard/summary': { body: { data: {} } } })
    // React logs caught render errors; keep the test output readable.
    const consoleError = console.error
    console.error = () => {}
    try {
      renderApp(tenantContext, '/')

      expect(await screen.findByRole('heading', { name: "This page couldn't be displayed" })).toBeInTheDocument()
      // The sidebar still works: the user can go elsewhere.
      expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Products' })).toBeInTheDocument()
    } finally {
      console.error = consoleError
    }
  })
})
