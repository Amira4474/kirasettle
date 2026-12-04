import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { formatMoney } from '../../lib/money'
import { acmeTenant, acmeCashier, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'
import type { Product } from '../products/types'
import type { Sale } from './types'

const cola: Product = {
  id: 7, sku: 'BEV-COLA-330', barcode: '9556001234567', name: 'Cola 330ml', description: null, price: '3.20',
  stock_quantity: 46, reorder_level: 12, is_low_stock: false, is_active: true, category: { id: 1, name: 'Drinks' },
  created_at: '', updated_at: '',
}
const water: Product = { ...cola, id: 8, sku: 'BEV-WATER-500', barcode: null, name: 'Mineral Water 500ml', price: '1.50' }

const sale: Sale = {
  id: 1, receipt_no: 'KS-20261201-0001', status: 'completed', payment_method: 'cash',
  subtotal: '7.90', discount_total: '0.00', total: '7.90', amount_tendered: '10.00', change_due: '2.10',
  items: [
    { product_id: 7, product_name: 'Cola 330ml', sku: 'BEV-COLA-330', unit_price: '3.20', quantity: 2, line_total: '6.40' },
    { product_id: 8, product_name: 'Mineral Water 500ml', sku: 'BEV-WATER-500', unit_price: '1.50', quantity: 1, line_total: '1.50' },
  ],
  cashier: { id: 2, name: 'Siti Cashier' }, customer: null, voided_at: null, void_reason: null, created_at: '2026-12-01T10:00:00+00:00',
}

const page = <T,>(data: T[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, from: 1, to: data.length } })
const money = (amount: string) => formatMoney(amount).replace(/\s/g, ' ')

function posApi(routes: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: acmeCashier } },
    'GET /api/v1/products': { body: page([cola, water]) },
    '/api/v1/products/lookup': { body: { data: cola } },
    'POST /api/v1/sales': { status: 201, body: { data: sale } },
    ...routes,
  })
}

function checkoutRequests(spy: ReturnType<typeof mockApi>): Request[] {
  return spy.mock.calls
    .map(([input]) => input)
    .filter((input): input is Request => input instanceof Request && input.method === 'POST' && new URL(input.url).pathname === '/api/v1/sales')
}

/** Opens the payment dialog and returns queries scoped to it. */
async function openPayment(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /^Pay / }))
  return within(await screen.findByRole('dialog', { name: 'Payment' }))
}

/** Cola ×2 (one scanned, one picked) + Water ×1 = 7.90. */
async function fillCart(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Scan or type a barcode / SKU'), '9556001234567{Enter}')
  await screen.findByText('Cola 330ml', { selector: 'p' })
  await user.click(screen.getByRole('button', { name: 'Add Cola 330ml' }))
  await user.click(screen.getByRole('button', { name: 'Add Mineral Water 500ml' }))
}

describe('POS', () => {
  it('builds a cart from a scan and clicks, with a live total and change', async () => {
    posApi()
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()

    await fillCart(user)

    expect(screen.getByLabelText('Quantity of Cola 330ml')).toHaveTextContent('2')
    expect(screen.getByTestId('cart-total')).toHaveTextContent(money('7.90'))

    const payment = await openPayment(user)
    expect(payment.getByTestId('payment-total')).toHaveTextContent(money('7.90'))
    await user.type(payment.getByLabelText('Cash received'), '10')
    expect(payment.getByText(money('2.10'))).toBeInTheDocument() // change
  })

  it('charges with product ids and quantities only, and shows the server receipt', async () => {
    const spy = posApi()
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()
    await fillCart(user)
    const payment = await openPayment(user)
    await user.type(payment.getByLabelText('Cash received'), '10')

    await user.click(payment.getByRole('button', { name: /Charge/ }))

    const receipt = within(await screen.findByRole('dialog', { name: 'Sale complete' }))
    expect(receipt.getByText('KS-20261201-0001', { exact: false })).toBeInTheDocument()
    expect(receipt.getByText(money('2.10'))).toBeInTheDocument()

    const [request] = checkoutRequests(spy)
    expect(request.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
    expect(await request.clone().json()).toEqual({
      items: [{ product_id: 7, quantity: 2 }, { product_id: 8, quantity: 1 }],
      payment_method: 'cash',
      amount_tendered: '10',
      discount: null,
      customer_id: null,
    })

    await user.click(receipt.getByRole('button', { name: 'New sale' }))
    expect(await screen.findByText('Scan or pick a product to start a sale.')).toBeInTheDocument()
  })

  it('reports an unknown barcode', async () => {
    posApi({ '/api/v1/products/lookup': { status: 404, body: { message: 'No active product with code "123".', code: 'product_not_found' } } })
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()

    await user.type(await screen.findByLabelText('Scan or type a barcode / SKU'), '123{Enter}')

    expect(await screen.findByText('No active product with code "123".')).toBeInTheDocument()
  })

  it('shows stock problems reported by the server', async () => {
    posApi({
      'POST /api/v1/sales': { status: 422, body: { message: 'Only 1 of Cola 330ml left in stock.', errors: { 'items.0.quantity': ['Only 1 of Cola 330ml left in stock.'] } } },
    })
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()
    await fillCart(user)
    const payment = await openPayment(user)
    await user.click(payment.getByRole('radio', { name: 'Card' }))

    await user.click(payment.getByRole('button', { name: /Charge/ }))

    expect(await payment.findByRole('alert')).toHaveTextContent('Only 1 of Cola 330ml left in stock.')
  })

  it('reuses the idempotency key for an identical retry, and not after the cart changes', async () => {
    const spy = posApi()
    // First attempt: the network fails (the server may or may not have saved the sale).
    const mocked = spy.getMockImplementation()!
    let failNext = true
    spy.mockImplementation(async (input, init) => {
      if (failNext && input instanceof Request && input.method === 'POST' && input.url.endsWith('/sales')) {
        failNext = false
        throw new TypeError('Failed to fetch')
      }
      return mocked(input, init)
    })
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()
    await fillCart(user)
    let payment = await openPayment(user)
    await user.click(payment.getByRole('radio', { name: 'Card' }))

    await user.click(payment.getByRole('button', { name: /Charge/ }))
    expect(await payment.findByRole('alert')).toBeInTheDocument()
    failNext = true // the retry fails too, so we stay on the POS
    await user.click(payment.getByRole('button', { name: /Charge/ }))
    await waitFor(() => expect(checkoutRequests(spy)).toHaveLength(2))

    // Back to the cart, change it, pay again.
    await user.click(payment.getByRole('button', { name: 'Back to cart' }))
    await user.click(screen.getByRole('button', { name: 'Remove Mineral Water 500ml' }))
    payment = await openPayment(user)
    await user.click(payment.getByRole('button', { name: /Charge/ }))
    await waitFor(() => expect(checkoutRequests(spy)).toHaveLength(3))

    const keys = checkoutRequests(spy).map((request) => request.headers.get('Idempotency-Key'))
    expect(keys[1]).toBe(keys[0]) // same cart → same key: the server can't charge twice
    expect(keys[2]).not.toBe(keys[0]) // different cart → new key
  })

  it('does not allow charging with too little cash', async () => {
    posApi()
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()
    await fillCart(user)
    const payment = await openPayment(user)

    await user.type(payment.getByLabelText('Cash received'), '5')

    expect(payment.getByText('Not enough cash for the total.')).toBeInTheDocument()
    expect(payment.getByRole('button', { name: /Charge/ })).toBeDisabled()
  })

  it('fills the cash received from a quick-cash button', async () => {
    posApi()
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()
    await fillCart(user)
    const payment = await openPayment(user)

    await user.click(payment.getByRole('button', { name: 'Exact' }))
    expect(payment.getByLabelText('Cash received')).toHaveValue('7.90')
    // Accessible names keep Intl's non-breaking space, so match the amount itself.
    await user.click(payment.getByRole('button', { name: /10\.00$/ }))
    expect(payment.getByLabelText('Cash received')).toHaveValue('10.00')
    expect(payment.getByText(money('2.10'))).toBeInTheDocument()
  })

  it('keeps the payment details when going back to the cart', async () => {
    posApi()
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()
    await fillCart(user)
    let payment = await openPayment(user)
    await user.type(payment.getByLabelText('Discount'), '0.40')

    await user.click(payment.getByRole('button', { name: 'Back to cart' }))
    expect(screen.getByTestId('cart-total')).toHaveTextContent(money('7.50')) // the cart footer shows the discount too

    payment = await openPayment(user)
    expect(payment.getByLabelText('Discount')).toHaveValue('0.40')
  })

  it('cannot open payment with an empty cart', async () => {
    posApi()
    renderApp(tenantContext, '/pos')

    expect(await screen.findByRole('button', { name: /^Pay / })).toBeDisabled()
  })
})

describe('POS customers', () => {
  it('attaches an existing customer to the sale', async () => {
    const spy = posApi({ 'GET /api/v1/customers': { body: page([{ id: 3, name: 'Nur Aisyah', phone: '012-3456789', email: null, notes: null, created_at: '' }]) } })
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()
    await fillCart(user)
    const payment = await openPayment(user)

    await user.type(payment.getByLabelText('Customer (optional)'), 'aisyah')
    await user.click(await payment.findByRole('button', { name: /Nur Aisyah/ }))
    expect(payment.getByText('Nur Aisyah')).toBeInTheDocument()
    await user.click(payment.getByRole('radio', { name: 'Card' }))
    await user.click(payment.getByRole('button', { name: /Charge/ }))

    await screen.findByRole('dialog', { name: 'Sale complete' })
    expect(await checkoutRequests(spy)[0].clone().json()).toMatchObject({ customer_id: 3 })
  })

  it('quick-adds a new customer from what was typed', async () => {
    const spy = posApi({
      'GET /api/v1/customers': { body: page([]) },
      'POST /api/v1/customers': { status: 201, body: { data: { id: 9, name: 'Ahmad', phone: '0198887777', email: null, notes: null, created_at: '' } } },
    })
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()
    await fillCart(user)
    const payment = await openPayment(user)

    await user.type(payment.getByLabelText('Customer (optional)'), '0198887777')
    await user.click(await payment.findByRole('button', { name: 'Add new customer' }))
    expect(payment.getByLabelText('Phone')).toHaveValue('0198887777') // digits typed → treated as the phone
    await user.type(payment.getByLabelText('Name'), 'Ahmad')
    await user.click(payment.getByRole('button', { name: 'Add customer' }))

    expect(await payment.findByText('Ahmad')).toBeInTheDocument()
    const created = spy.mock.calls.map(([i]) => i).find((i): i is Request => i instanceof Request && i.method === 'POST' && i.url.endsWith('/customers'))
    expect(await created?.clone().json()).toEqual({ name: 'Ahmad', phone: '0198887777', email: null, notes: null })
  })
})

describe('POS product grid', () => {
  it('asks for a larger page and says when not every product is shown', async () => {
    const spy = posApi({
      'GET /api/v1/products': { body: { data: [cola, water], meta: { current_page: 1, last_page: 3, per_page: 48, total: 120, from: 1, to: 48 } } },
    })
    renderApp(tenantContext, '/pos')

    expect(await screen.findByText('Showing 48 of 120 products. Search or scan to find the others.')).toBeInTheDocument()
    const url = spy.mock.calls.map(([i]) => (i instanceof Request ? new URL(i.url) : null)).find((u) => u?.pathname === '/api/v1/products')
    expect(url?.searchParams.get('per_page')).toBe('48')
  })
})

describe('POS on small screens', () => {
  it('shows a checkout bar with the count and total once the cart has items', async () => {
    posApi()
    renderApp(tenantContext, '/pos')
    const user = userEvent.setup()

    await screen.findByRole('button', { name: 'Add Cola 330ml' })
    expect(screen.queryByRole('button', { name: 'Checkout' })).not.toBeInTheDocument() // empty cart: no bar

    await user.click(screen.getByRole('button', { name: 'Add Cola 330ml' }))
    expect(screen.getByRole('link', { name: /1 item\(s\)/ })).toHaveAttribute('href', '#cart')

    await user.click(screen.getByRole('button', { name: 'Checkout' }))
    expect(await screen.findByRole('dialog', { name: 'Payment' })).toBeInTheDocument()
  })
})
