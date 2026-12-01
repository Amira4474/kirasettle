import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { acmeAdmin, acmeCashier, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'
import type { Category } from './types'

const beverages: Category = {
  id: 1,
  name: 'Beverages',
  slug: 'beverages',
  description: 'Hot and cold drinks',
  created_at: '2026-12-01T10:00:00+00:00',
  updated_at: '2026-12-01T10:00:00+00:00',
}

const page = (data: Category[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, from: 1, to: data.length } })

function shopApi(user: typeof acmeAdmin, routes: Parameters<typeof mockApi>[0]) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: user } },
    'GET /api/v1/categories': { body: page([beverages]) },
    ...routes,
  })
}

/** Body of the first request sent to METHOD path, parsed as JSON. */
async function sentBody(spy: ReturnType<typeof mockApi>, method: string, path: string): Promise<unknown> {
  const call = spy.mock.calls.find(([input]) => input instanceof Request && input.method === method && new URL(input.url).pathname === path)
  return call ? (call[0] as Request).clone().json() : undefined
}

describe('Categories page (admin)', () => {
  it('lists categories', async () => {
    shopApi(acmeAdmin, {})
    renderApp(tenantContext, '/categories')

    const table = await screen.findByRole('table', { name: 'Categories' })
    expect(within(table).getByText('Beverages')).toBeInTheDocument()
    expect(within(table).getByText('Hot and cold drinks')).toBeInTheDocument()
  })

  it('creates a category', async () => {
    const spy = shopApi(acmeAdmin, { 'POST /api/v1/categories': { status: 201, body: { data: { ...beverages, id: 2, name: 'Snacks' } } } })
    renderApp(tenantContext, '/categories')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New category' }))
    await user.type(screen.getByLabelText('Name'), 'Snacks')
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(await screen.findByText('"Snacks" created.')).toBeInTheDocument()
    expect(await sentBody(spy, 'POST', '/api/v1/categories')).toEqual({ name: 'Snacks', description: '' })
    // The dialog closed after saving.
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Create category' })).not.toBeInTheDocument())
  })

  it('edits a category with its current values filled in', async () => {
    const spy = shopApi(acmeAdmin, { 'PUT /api/v1/categories/1': { body: { data: { ...beverages, name: 'Drinks' } } } })
    renderApp(tenantContext, '/categories')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Edit Beverages' }))
    const name = screen.getByLabelText('Name')
    expect(name).toHaveValue('Beverages')
    expect(screen.getByLabelText('Description')).toHaveValue('Hot and cold drinks')

    await user.clear(name)
    await user.type(name, 'Drinks')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('"Drinks" saved.')).toBeInTheDocument()
    expect(await sentBody(spy, 'PUT', '/api/v1/categories/1')).toEqual({ name: 'Drinks', description: 'Hot and cold drinks' })
  })

  it("shows the server's duplicate-name error on the field", async () => {
    shopApi(acmeAdmin, {
      'POST /api/v1/categories': { status: 422, body: { message: 'The name has already been taken.', errors: { name: ['The name has already been taken.'] } } },
    })
    renderApp(tenantContext, '/categories')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New category' }))
    await user.type(screen.getByLabelText('Name'), 'beverages')
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(await screen.findByText('The name has already been taken.')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
  })

  it('deletes a category after confirmation', async () => {
    const spy = shopApi(acmeAdmin, { 'DELETE /api/v1/categories/1': { status: 204 } })
    renderApp(tenantContext, '/categories')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Delete Beverages' }))
    expect(screen.getByRole('heading', { name: 'Delete "Beverages"?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete category' }))

    expect(await screen.findByText('"Beverages" deleted.')).toBeInTheDocument()
    expect(spy.mock.calls.some(([input]) => input instanceof Request && input.method === 'DELETE')).toBe(true)
  })
})

describe('Categories page (cashier)', () => {
  it('is read-only', async () => {
    shopApi(acmeCashier, {})
    renderApp(tenantContext, '/categories')

    expect(await screen.findByText('Beverages')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'New category' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Edit/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).not.toBeInTheDocument()
  })
})
