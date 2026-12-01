import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { formatMoney } from '../../lib/money'
import { acmeAdmin, acmeCashier, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'
import type { Sale } from './types'

const sale: Sale = {
  id: 5, receipt_no: 'KS-20261201-0002', status: 'completed', payment_method: 'cash',
  subtotal: '6.40', discount_total: '0.00', total: '6.40', amount_tendered: '10.00', change_due: '3.60',
  items: [{ product_id: 7, product_name: 'Cola 330ml', sku: 'BEV-COLA-330', unit_price: '3.20', quantity: 2, line_total: '6.40' }],
  cashier: { id: 2, name: 'Siti Cashier' }, customer: { id: 3, name: 'Nur Aisyah' },
  voided_at: null, voided_by: null, void_reason: null, created_at: '2026-12-01T10:00:00+00:00',
}
const settings = { name: 'Acme Mart', currency: 'MYR', timezone: 'Asia/Kuala_Lumpur', receipt_header: 'Jalan Telawi 3, Bangsar', receipt_footer: 'Goods sold are not returnable.' }
const page = <T,>(data: T[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 20, total: data.length, from: 1, to: data.length } })

function shopApi(user: typeof acmeAdmin, routes: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: user } },
    '/api/v1/settings': { body: { data: settings } },
    'GET /api/v1/sales': { body: page([sale]) },
    'GET /api/v1/sales/5': { body: { data: sale } },
    ...routes,
  })
}

describe('Sales history', () => {
  it('lists sales with cashier and customer, and sends filters from the URL', async () => {
    const spy = shopApi(acmeAdmin)
    renderApp(tenantContext, '/sales?status=completed&from=2026-12-01&to=2026-12-01')

    const table = await screen.findByRole('table', { name: 'Sales' })
    expect(within(table).getByRole('link', { name: 'KS-20261201-0002' })).toHaveAttribute('href', '/sales/5')
    expect(within(table).getByText('Siti Cashier')).toBeInTheDocument()
    expect(within(table).getByText('Nur Aisyah')).toBeInTheDocument()

    const url = spy.mock.calls.map(([i]) => (i instanceof Request ? new URL(i.url) : null)).find((u) => u?.pathname === '/api/v1/sales')
    expect(url?.search).toBe('?page=1&status=completed&from=2026-12-01&to=2026-12-01')
  })

  it("shows the receipt with the shop's header, footer and the customer", async () => {
    shopApi(acmeAdmin)
    renderApp(tenantContext, '/sales/5')

    expect(await screen.findByText('Jalan Telawi 3, Bangsar')).toBeInTheDocument()
    expect(await screen.findByText('Goods sold are not returnable.')).toBeInTheDocument()
    expect(screen.getByText('Customer: Nur Aisyah')).toBeInTheDocument()
    expect(screen.getByText(formatMoney('3.60').replace(/\s/g, ' '))).toBeInTheDocument() // change
  })

  it('voids a sale with a reason', async () => {
    const voided: Sale = { ...sale, status: 'voided', voided_at: '2026-12-01T11:00:00+00:00', voided_by: { id: 1, name: 'Acme Owner' }, void_reason: 'Wrong item' }
    // Like the real server, the sale reads as voided once the void went through:
    // the app refetches it after invalidating the sales cache.
    let isVoided = false
    const spy = shopApi(acmeAdmin, {
      'GET /api/v1/sales/5': { get body() { return { data: isVoided ? voided : sale } } },
      'POST /api/v1/sales/5/void': { get body() { isVoided = true; return { data: voided } } },
    })
    renderApp(tenantContext, '/sales/5')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Void sale' }))
    const dialog = within(await screen.findByRole('dialog'))
    const confirm = dialog.getByRole('button', { name: 'Void sale' })
    expect(confirm).toBeDisabled() // a reason is required
    await user.type(dialog.getByLabelText('Reason'), 'Wrong item')
    await user.click(confirm)

    expect(await screen.findByText('KS-20261201-0002 voided. Stock returned.')).toBeInTheDocument()
    expect(await screen.findByText('VOIDED')).toBeInTheDocument() // the stamp on the receipt
    expect(screen.getByText(/by Acme Owner: Wrong item/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Void sale' })).not.toBeInTheDocument()
    const request = spy.mock.calls.map(([i]) => i).find((i): i is Request => i instanceof Request && i.url.endsWith('/void'))
    expect(await request?.clone().json()).toEqual({ reason: 'Wrong item' })
  })

  it('does not offer voiding to cashiers', async () => {
    shopApi(acmeCashier)
    renderApp(tenantContext, '/sales/5')

    expect(await screen.findByText('Cola 330ml')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Void sale' })).not.toBeInTheDocument()
  })
})
