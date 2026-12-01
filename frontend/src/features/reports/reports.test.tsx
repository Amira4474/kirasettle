import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { addDays, todayIn } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { acmeAdmin, acmeCashier, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'

const money = (amount: string) => formatMoney(amount).replace(/\s/g, ' ')
const totals = { transactions: 3, gross_sales: '14.80', discounts: '0.40', revenue: '14.40', items_sold: 7, average_sale: '4.80' }

function reportApi(user: typeof acmeAdmin = acmeAdmin) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: user } },
    '/api/v1/reports/sales': {
      // The response depends on group_by, like the real API.
      body: { data: [{ date: '2026-12-01', transactions: 3, items_sold: 7, revenue: '14.40' }], meta: { from: '2026-12-01', to: '2026-12-01', group_by: 'day', totals } },
    },
  })
}

function reportRequests(spy: ReturnType<typeof mockApi>): URLSearchParams[] {
  return spy.mock.calls
    .map(([input]) => (input instanceof Request ? new URL(input.url) : null))
    .filter((url): url is URL => url?.pathname === '/api/v1/reports/sales')
    .map((url) => url.searchParams)
}

describe('Reports', () => {
  it("defaults to the last 30 days in the shop's timezone, and shows totals", async () => {
    const spy = reportApi()
    renderApp(tenantContext, '/reports')

    expect((await screen.findByText('Revenue', { selector: 'dt' })).nextElementSibling).toHaveTextContent(money('14.40'))
    // The totals reconcile product sales (before discounts) with revenue.
    expect(screen.getByText(`${money('14.80')} sales − ${money('0.40')} discounts`)).toBeInTheDocument()
    const today = todayIn('Asia/Kuala_Lumpur')
    const [params] = reportRequests(spy)
    expect(params.get('from')).toBe(addDays(today, -29))
    expect(params.get('to')).toBe(today)
    expect(params.get('group_by')).toBe('day')
  })

  it('applies presets and grouping, and keeps the export link in step', async () => {
    const spy = reportApi()
    const router = renderApp(tenantContext, '/reports')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Last 7 days' }))
    await user.click(screen.getByRole('tab', { name: 'By product' }))

    const today = todayIn('Asia/Kuala_Lumpur')
    await waitFor(() => expect(reportRequests(spy).at(-1)?.get('group_by')).toBe('product'))
    expect(reportRequests(spy).at(-1)?.get('from')).toBe(addDays(today, -6))
    expect(screen.getByRole('button', { name: 'Last 7 days' })).toHaveAttribute('aria-pressed', 'true')
    expect(router.state.location.search).toContain('group=product')
    expect(screen.getByRole('link', { name: 'Export CSV' })).toHaveAttribute(
      'href',
      `/api/v1/reports/sales/export?from=${addDays(today, -6)}&to=${today}&group_by=product`,
    )
  })

  it('shows ranked bars and a full table for products', async () => {
    mockApi({
      '/api/v1/tenant': { body: { data: acmeTenant } },
      '/api/v1/auth/me': { body: { data: acmeAdmin } },
      '/api/v1/reports/sales': {
        body: {
          data: [
            { product_id: 1, name: 'Cola 330ml', sku: 'COLA', quantity: 2, revenue: '6.40' },
            { product_id: 2, name: 'Mineral Water 500ml', sku: 'WATER', quantity: 4, revenue: '6.00' },
          ],
          meta: { from: '2026-12-01', to: '2026-12-01', group_by: 'product', totals },
        },
      },
    })
    renderApp(tenantContext, '/reports?group=product')

    const bars = await screen.findByRole('list', { name: 'Revenue per product' })
    expect(within(bars).getAllByRole('listitem')[0]).toHaveTextContent('Cola 330ml')
    const table = screen.getByRole('table', { name: 'Revenue per product' })
    expect(within(table).getByText('WATER')).toBeInTheDocument()
    expect(within(table).getByText(money('6.00'))).toBeInTheDocument()
  })

  it('is not available to cashiers', async () => {
    reportApi(acmeCashier)
    renderApp(tenantContext, '/reports')

    expect(await screen.findByText("You don't have access to this page")).toBeInTheDocument()
  })
})
