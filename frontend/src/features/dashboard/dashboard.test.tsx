import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { formatMoney } from '../../lib/money'
import { acmeAdmin, acmeCashier, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'
import type { DashboardSummary } from './types'

const money = (amount: string) => formatMoney(amount).replace(/\s/g, ' ')
const days = ['2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01']

function summary(overrides: Partial<DashboardSummary> = {}): DashboardSummary {
  return {
    scope: 'shop',
    timezone: 'Asia/Kuala_Lumpur',
    today: { transactions: 2, gross_sales: '10.90', discounts: '0.00', revenue: '10.90', items_sold: 5, average_sale: '5.45' },
    last_7_days: days.map((date, i) => ({ date, transactions: i === 6 ? 2 : 0, items_sold: i === 6 ? 5 : 0, revenue: i === 6 ? '10.90' : i === 5 ? '3.20' : '0.00' })),
    low_stock: { count: 1, products: [{ id: 2, name: 'Mineral Water 500ml', sku: 'BEV-WATER-500', stock_quantity: 3, reorder_level: 24 }] },
    recent_sales: [],
    ...overrides,
  }
}

function shopApi(user: typeof acmeAdmin, data: DashboardSummary) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: user } },
    '/api/v1/dashboard/summary': { body: { data } },
  })
}

describe('Dashboard', () => {
  it("shows today's figures as stat tiles", async () => {
    shopApi(acmeAdmin, summary())
    renderApp(tenantContext, '/')

    const salesToday = await screen.findByText('Sales today')
    expect(salesToday.nextElementSibling).toHaveTextContent(money('10.90'))
    expect(screen.getByText('5 items sold')).toBeInTheDocument()
    expect(screen.getByText('Average sale').nextElementSibling).toHaveTextContent(money('5.45'))
  })

  it("lists every day of the chart in its table view, including quiet days", async () => {
    shopApi(acmeAdmin, summary())
    renderApp(tenantContext, '/')
    const user = userEvent.setup()

    // The chart library is lazy-loaded; its first import in a test run can take over a second.
    await user.click(await screen.findByText('Show as table', {}, { timeout: 5000 }))
    const table = screen.getByRole('table', { name: 'Revenue per day, last 7 days' })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(7)
    expect(rows[0]).toHaveTextContent(money('0.00'))
    expect(rows[6]).toHaveTextContent(money('10.90'))
  })

  it('shows low-stock products with a text status', async () => {
    shopApi(acmeAdmin, summary())
    renderApp(tenantContext, '/')

    expect(await screen.findByText('Mineral Water 500ml')).toBeInTheDocument()
    expect(screen.getByText('3 left')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/inventory?low_stock=1')
  })

  it("labels a cashier's figures as their own", async () => {
    shopApi(acmeCashier, summary({ scope: 'own' }))
    renderApp(tenantContext, '/')

    expect(await screen.findByText('Your sales today')).toBeInTheDocument()
    expect(screen.getByText('Your revenue, last 7 days')).toBeInTheDocument()
  })
})
