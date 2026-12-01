import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { acmeAdmin, acmeCashier, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'
import type { Customer } from './types'

const aisyah: Customer = { id: 3, name: 'Nur Aisyah', phone: '012-3456789', email: null, notes: null, sales_count: 2, created_at: '' }
const page = <T,>(data: T[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, from: 1, to: data.length } })

function shopApi(user: typeof acmeAdmin, routes: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: user } },
    'GET /api/v1/customers': { body: page([aisyah]) },
    ...routes,
  })
}

describe('Customers page', () => {
  it('lists customers with a link to their sales', async () => {
    shopApi(acmeAdmin)
    renderApp(tenantContext, '/customers')

    const table = await screen.findByRole('table', { name: 'Customers' })
    expect(within(table).getByText('012-3456789')).toBeInTheDocument()
    expect(within(table).getByRole('link', { name: '2' })).toHaveAttribute('href', '/sales?customer=3')
  })

  it('lets a cashier add a customer, sending empty fields as null', async () => {
    const spy = shopApi(acmeCashier, { 'POST /api/v1/customers': { status: 201, body: { data: { ...aisyah, id: 4, name: 'Mei Ling' } } } })
    renderApp(tenantContext, '/customers')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New customer' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Name'), 'Mei Ling')
    await user.click(dialog.getByRole('button', { name: 'Add customer' }))

    expect(await screen.findByText('Mei Ling added.')).toBeInTheDocument()
    const request = spy.mock.calls.map(([i]) => i).find((i): i is Request => i instanceof Request && i.method === 'POST')
    expect(await request?.clone().json()).toEqual({ name: 'Mei Ling', phone: null, email: null, notes: null })
    // Cashiers can't delete.
    expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument()
  })

  it('explains why a customer with sales cannot be deleted', async () => {
    shopApi(acmeAdmin, {
      'DELETE /api/v1/customers/3': { status: 409, body: { message: 'This customer has sales on record and cannot be deleted.', code: 'customer_has_sales' } },
    })
    renderApp(tenantContext, '/customers')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Delete Nur Aisyah' }))
    await user.click(screen.getByRole('button', { name: 'Delete customer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('has sales on record')
  })
})
