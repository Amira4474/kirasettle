import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { formatMoney } from '../../lib/money'
import { acmeAdmin, acmeCashier, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'
import type { Product } from './types'

const cola: Product = {
  id: 7,
  sku: 'BEV-COLA-330',
  barcode: '9556001234567',
  name: 'Cola 330ml',
  description: null,
  price: '2.50',
  cost: '1.10',
  stock_quantity: 3,
  reorder_level: 12,
  is_low_stock: true,
  is_active: true,
  category: { id: 1, name: 'Drinks' },
  created_at: '2026-12-01T10:00:00+00:00',
  updated_at: '2026-12-01T10:00:00+00:00',
}

const page = <T,>(data: T[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, from: 1, to: data.length } })
const drinks = { id: 1, name: 'Drinks', slug: 'drinks', description: null, created_at: '', updated_at: '' }

function shopApi(user: typeof acmeAdmin, routes: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: user } },
    'GET /api/v1/products': { body: page([cola]) },
    'GET /api/v1/categories': { body: page([drinks]) },
    ...routes,
  })
}

async function sentJson(spy: ReturnType<typeof mockApi>, method: string, path: string): Promise<unknown> {
  const call = spy.mock.calls.find(([input]) => input instanceof Request && input.method === method && new URL(input.url).pathname === path)
  return call ? (call[0] as Request).clone().json() : undefined
}

describe('Products page', () => {
  it('lists products with formatted price and a low-stock badge', async () => {
    shopApi(acmeAdmin)
    renderApp(tenantContext, '/products')

    const table = await screen.findByRole('table', { name: 'Products' })
    const row = within(table).getByText('Cola 330ml').closest('tr')!
    expect(within(row).getByText('BEV-COLA-330')).toBeInTheDocument()
    // Intl puts a non-breaking space between currency and amount; the DOM text is normalised to a plain space.
    expect(within(row).getByText(formatMoney('2.50').replace(/\s/g, ' '))).toBeInTheDocument()
    expect(within(row).getByText('Low')).toBeInTheDocument()
  })

  it('sends filters to the API from the URL', async () => {
    const spy = shopApi(acmeAdmin)
    renderApp(tenantContext, '/products?category=1&status=inactive&low_stock=1')

    await screen.findByRole('table', { name: 'Products' })
    const urls = spy.mock.calls.map(([input]) => (input instanceof Request ? new URL(input.url) : null)).filter((url) => url?.pathname === '/api/v1/products')
    expect(urls[0]?.search).toBe('?page=1&category_id=1&status=inactive&low_stock=1')
    expect(screen.getByLabelText('Low stock only')).toBeChecked()
  })

  it('creates a product, sending money as a string', async () => {
    const spy = shopApi(acmeAdmin, { 'POST /api/v1/products': { status: 201, body: { data: { ...cola, id: 8, name: 'Lemon Tea' } } } })
    renderApp(tenantContext, '/products')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New product' }))
    // The page has its own "Category" filter: look inside the dialog only.
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Name'), 'Lemon Tea')
    await user.type(dialog.getByLabelText('SKU'), 'bev-lemon')
    await user.selectOptions(await dialog.findByRole('combobox', { name: 'Category' }), 'Drinks')
    await user.type(dialog.getByLabelText('Price'), '3.2')
    await user.click(dialog.getByRole('button', { name: 'Create product' }))

    expect(await screen.findByText('"Lemon Tea" created.')).toBeInTheDocument()
    expect(await sentJson(spy, 'POST', '/api/v1/products')).toEqual({
      name: 'Lemon Tea',
      sku: 'bev-lemon',
      barcode: null,
      category_id: 1,
      price: '3.2', // a string: the server normalises it to "3.20"
      cost: null,
      reorder_level: 5,
      description: null,
      is_active: true,
    })
  })

  it('validates money and the category in the browser', async () => {
    shopApi(acmeAdmin)
    renderApp(tenantContext, '/products')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New product' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Name'), 'Odd')
    await user.type(dialog.getByLabelText('SKU'), 'ODD-1')
    await user.type(dialog.getByLabelText('Price'), '1.999')
    await user.click(dialog.getByRole('button', { name: 'Create product' }))

    expect(await dialog.findByText('Enter an amount like 12.50.')).toBeInTheDocument()
    expect(dialog.getByRole('combobox', { name: 'Category' })).toHaveAttribute('aria-invalid', 'true')
    expect(dialog.getByText('Choose a category.')).toBeInTheDocument()
  })

  it('edits a product with its values filled in, including cost for admins', async () => {
    shopApi(acmeAdmin)
    renderApp(tenantContext, '/products')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Edit Cola 330ml' }))
    const dialog = within(await screen.findByRole('dialog'))

    expect(dialog.getByLabelText('Price')).toHaveValue('2.50')
    expect(dialog.getByLabelText('Cost')).toHaveValue('1.10')
    expect(await dialog.findByRole('combobox', { name: 'Category' })).toHaveValue('1')
    expect(dialog.getByText(/Stock \(3\) is changed on the Inventory page/)).toBeInTheDocument()
  })

  it('is read-only for cashiers', async () => {
    shopApi(acmeCashier, { 'GET /api/v1/products': { body: page([{ ...cola, cost: undefined }]) } })
    renderApp(tenantContext, '/products')

    expect(await screen.findByText('Cola 330ml')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'New product' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Archive/ })).not.toBeInTheDocument()
  })
})

describe('Deleting a category that has products', () => {
  it('shows the API explanation', async () => {
    shopApi(acmeAdmin, {
      'DELETE /api/v1/categories/1': {
        status: 409,
        body: { message: 'This category still has products. Move them to another category first.', code: 'category_has_products' },
      },
    })
    renderApp(tenantContext, '/categories')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Delete Drinks' }))
    await user.click(screen.getByRole('button', { name: 'Delete category' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This category still has products.')
  })
})

describe('Product form loading', () => {
  it('keeps the category of a product being edited even when categories load slowly', async () => {
    // The page itself doesn't preload categories here: only the dialog asks for them.
    let releaseCategories: () => void = () => {}
    const categoriesReady = new Promise<void>((resolve) => (releaseCategories = resolve))
    const spy = shopApi(acmeAdmin)
    const mocked = spy.getMockImplementation()!
    spy.mockImplementation(async (input, init) => {
      if (input instanceof Request && new URL(input.url).pathname === '/api/v1/categories') await categoriesReady
      return mocked(input, init)
    })
    renderApp(tenantContext, '/products')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Edit Cola 330ml' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText('Loading…')).toBeInTheDocument()

    releaseCategories()
    expect(await dialog.findByRole('combobox', { name: 'Category' })).toHaveValue('1')
  })
})
