import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { acmeAdmin, acmeCashier, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'
import type { Product } from '../products/types'
import type { StockMovement } from './types'

const cola: Product = {
  id: 7, sku: 'BEV-COLA-330', barcode: null, name: 'Cola 330ml', description: null, price: '3.20', cost: '1.10',
  stock_quantity: 2, reorder_level: 12, is_low_stock: true, is_active: true, category: { id: 1, name: 'Drinks' },
  created_at: '2026-12-01T10:00:00+00:00', updated_at: '2026-12-01T10:00:00+00:00',
}

const received: StockMovement = {
  id: 1, type: 'stock_in', quantity: 24, balance_after: 26, reason: 'INV-1001',
  product: { id: 7, name: 'Cola 330ml', sku: 'BEV-COLA-330' }, user: { id: 1, name: 'Acme Owner' }, created_at: '2026-12-01T10:00:00+00:00',
}

const page = <T,>(data: T[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, from: 1, to: data.length } })

function shopApi(user: typeof acmeAdmin, routes: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: user } },
    'GET /api/v1/products': { body: page([cola]) },
    'GET /api/v1/stock-movements': { body: page([received]) },
    ...routes,
  })
}

async function sentJson(spy: ReturnType<typeof mockApi>, method: string, path: string): Promise<unknown> {
  const call = spy.mock.calls.find(([input]) => input instanceof Request && input.method === method && new URL(input.url).pathname === path)
  return call ? (call[0] as Request).clone().json() : undefined
}

describe('Stock levels', () => {
  it('receives stock with a live preview and sends a whole number', async () => {
    const spy = shopApi(acmeAdmin, {
      'POST /api/v1/products/7/stock-in': { status: 201, body: { data: received, product: { ...cola, stock_quantity: 26 } } },
    })
    renderApp(tenantContext, '/inventory')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Receive stock for Cola 330ml' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText('Currently in stock: 2')).toBeInTheDocument()

    await user.type(dialog.getByLabelText('Quantity received'), '24')
    expect(dialog.getByText('26')).toBeInTheDocument() // "New stock: 26"
    await user.type(dialog.getByLabelText('Note'), 'INV-1001')
    await user.click(dialog.getByRole('button', { name: 'Receive stock' }))

    expect(await screen.findByText('Received 24 × Cola 330ml. Stock is now 26.')).toBeInTheDocument()
    expect(await sentJson(spy, 'POST', '/api/v1/products/7/stock-in')).toEqual({ quantity: 24, note: 'INV-1001' })
  })

  it('sends removals as a negative adjustment and requires a reason', async () => {
    const spy = shopApi(acmeAdmin, {
      'POST /api/v1/products/7/adjustments': { status: 201, body: { data: { ...received, type: 'adjustment', quantity: -1, balance_after: 1 }, product: cola } },
    })
    renderApp(tenantContext, '/inventory')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Adjust stock for Cola 330ml' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Quantity'), '1')
    await user.click(dialog.getByRole('button', { name: 'Save adjustment' }))
    expect(await dialog.findByText('Say why, e.g. "Damaged" or "Stock count".')).toBeInTheDocument()

    await user.type(dialog.getByLabelText('Reason'), 'Damaged')
    await user.click(dialog.getByRole('button', { name: 'Save adjustment' }))

    expect(await screen.findByText('Cola 330ml adjusted. Stock is now 1.')).toBeInTheDocument()
    expect(await sentJson(spy, 'POST', '/api/v1/products/7/adjustments')).toEqual({ quantity: -1, reason: 'Damaged' })
  })

  it("shows the server's below-zero refusal on the quantity field", async () => {
    shopApi(acmeAdmin, {
      'POST /api/v1/products/7/adjustments': {
        status: 422,
        body: { message: "Only 2 in stock: the stock can't go below zero.", errors: { quantity: ["Only 2 in stock: the stock can't go below zero."] } },
      },
    })
    renderApp(tenantContext, '/inventory')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Adjust stock for Cola 330ml' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Quantity'), '5')
    expect(dialog.getByText(/can’t go below zero/)).toBeInTheDocument() // the local preview warns first
    await user.type(dialog.getByLabelText('Reason'), 'Damaged')
    await user.click(dialog.getByRole('button', { name: 'Save adjustment' }))

    expect(await dialog.findByText("Only 2 in stock: the stock can't go below zero.")).toBeInTheDocument()
  })

  it('lets cashiers see stock and history, but not change stock', async () => {
    shopApi(acmeCashier)
    renderApp(tenantContext, '/inventory')

    expect(await screen.findByText('Cola 330ml')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Receive stock/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Stock history for Cola 330ml' })).toBeInTheDocument()
  })
})

describe('Movements', () => {
  it('opens a product history from the stock levels tab', async () => {
    const spy = shopApi(acmeAdmin)
    const router = renderApp(tenantContext, '/inventory')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: 'Stock history for Cola 330ml' }))

    expect(router.state.location.pathname).toBe('/inventory/movements')
    expect(router.state.location.search).toBe('?product=7')
    const table = await screen.findByRole('table', { name: 'Stock movements' })
    expect(within(table).getByText('+24')).toBeInTheDocument()
    expect(within(table).getByText('INV-1001')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Movements' })).toHaveAttribute('aria-current', 'page')

    const movementUrls = spy.mock.calls
      .map(([input]) => (input instanceof Request ? new URL(input.url) : null))
      .filter((url) => url?.pathname === '/api/v1/stock-movements')
    expect(movementUrls.at(-1)?.search).toBe('?page=1&product_id=7')
  })
})
