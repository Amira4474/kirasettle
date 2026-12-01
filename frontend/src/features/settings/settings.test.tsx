import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { formatMoney } from '../../lib/money'
import { acmeAdmin, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'

const settings = { name: 'Acme Mart', currency: 'MYR', timezone: 'Asia/Kuala_Lumpur', receipt_header: null, receipt_footer: null }

describe('Settings page', () => {
  it('saves the settings and updates the shop name and currency everywhere without a reload', async () => {
    const saved = { ...settings, name: 'Acme Mart Bangsar', currency: 'SGD', receipt_footer: 'Thank you!' }
    const spy = mockApi({
      '/api/v1/tenant': { body: { data: acmeTenant } },
      '/api/v1/auth/me': { body: { data: acmeAdmin } },
      'GET /api/v1/settings': { body: { data: settings } },
      'PUT /api/v1/settings': { body: { data: saved } },
    })
    renderApp(tenantContext, '/settings')
    const user = userEvent.setup()

    const name = await screen.findByLabelText('Shop name')
    expect(screen.getByRole('button', { name: 'Save settings' })).toBeDisabled() // nothing changed yet
    await user.clear(name)
    await user.type(name, 'Acme Mart Bangsar')
    await user.selectOptions(screen.getByLabelText('Currency'), 'SGD')
    const example = formatMoney('1234.50', 'SGD').replace(/\s/g, ' ').replace(/[$.]/g, '\\$&') // DOM text has plain spaces
    expect(screen.getByText(new RegExp(`Example: ${example}`))).toBeInTheDocument()
    await user.type(screen.getByLabelText('Footer'), 'Thank you!')
    await user.click(screen.getByRole('button', { name: 'Save settings' }))

    expect(await screen.findByText('Settings saved.')).toBeInTheDocument()
    // The sidebar's brand subtitle comes from the cached tenant, updated by setQueryData.
    expect(within(screen.getByRole('complementary')).getByText('Acme Mart Bangsar')).toBeInTheDocument()
    const request = spy.mock.calls.map(([i]) => i).find((i): i is Request => i instanceof Request && i.method === 'PUT')
    expect(await request?.clone().json()).toEqual({
      name: 'Acme Mart Bangsar', currency: 'SGD', timezone: 'Asia/Kuala_Lumpur', receipt_header: null, receipt_footer: 'Thank you!',
    })
  })
})

describe("Shop currency", () => {
  it('formats prices in the currency from the shop settings', async () => {
    mockApi({
      '/api/v1/tenant': { body: { data: { ...acmeTenant, currency: 'SGD' } } },
      '/api/v1/auth/me': { body: { data: acmeAdmin } },
      'GET /api/v1/products': {
        body: { data: [{ id: 1, sku: 'A', barcode: null, name: 'Kaya Toast', description: null, price: '4.50', stock_quantity: 5, reorder_level: 1, is_low_stock: false, is_active: true, category: { id: 1, name: 'Food' }, created_at: '', updated_at: '' }], meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 } },
      },
      'GET /api/v1/categories': { body: { data: [], meta: { current_page: 1, last_page: 1, per_page: 100, total: 0, from: null, to: null } } },
    })
    renderApp(tenantContext, '/products')

    expect(await screen.findByText(formatMoney('4.50', 'SGD').replace(/\s/g, ' '))).toBeInTheDocument()
  })
})
