import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { acmeAdmin, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'
import type { StaffUser } from './types'

const owner: StaffUser = { id: 1, name: 'Acme Owner', email: 'owner@acme.test', role: 'admin', is_active: true }
const siti: StaffUser = { id: 2, name: 'Siti Cashier', email: 'cashier@acme.test', role: 'cashier', is_active: true }
const page = <T,>(data: T[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 20, total: data.length, from: 1, to: data.length } })

function usersApi(routes: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: acmeAdmin } },
    'GET /api/v1/users': { body: page([owner, siti]) },
    ...routes,
  })
}

describe('Users page', () => {
  it('creates a staff account and shows its password once', async () => {
    usersApi({ 'POST /api/v1/users': { status: 201, body: { data: { ...siti, id: 3, name: 'Ali', email: 'ali@acme.test' }, password: 'Gen3ratedPassw0rd' } } })
    renderApp(tenantContext, '/users')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New staff account' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Name'), 'Ali')
    await user.type(dialog.getByLabelText('Email'), 'ali@acme.test')
    await user.click(dialog.getByRole('button', { name: 'Create account' }))

    expect(await dialog.findByText('Gen3ratedPassw0rd')).toBeInTheDocument()
    expect(dialog.getByRole('heading', { name: 'Account created' })).toBeInTheDocument()
  })

  it("does not let an admin change their own role or active status", async () => {
    usersApi()
    renderApp(tenantContext, '/users')
    const user = userEvent.setup()

    expect(await screen.findByText('(you)')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reset password for Acme Owner' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Edit Acme Owner' }))
    const dialog = within(await screen.findByRole('dialog'))

    expect(dialog.getByRole('combobox', { name: 'Role' })).toBeDisabled()
    expect(dialog.getByLabelText('Active')).toBeDisabled()
  })

  it('deactivates a cashier', async () => {
    const spy = usersApi({ 'PUT /api/v1/users/2': { body: { data: { ...siti, is_active: false } } } })
    renderApp(tenantContext, '/users')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Edit Siti Cashier' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByLabelText('Active'))
    await user.click(dialog.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Siti Cashier saved.')).toBeInTheDocument()
    const request = spy.mock.calls.map(([i]) => i).find((i): i is Request => i instanceof Request && i.method === 'PUT')
    expect(await request?.clone().json()).toEqual({ name: 'Siti Cashier', email: 'cashier@acme.test', role: 'cashier', is_active: false })
  })

  it('resets a password after confirmation', async () => {
    usersApi({ 'POST /api/v1/users/2/reset-password': { body: { data: { password: 'Fr3shPassw0rd' } } } })
    renderApp(tenantContext, '/users')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Reset password for Siti Cashier' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Reset password' }))

    expect(await dialog.findByText('Fr3shPassw0rd')).toBeInTheDocument()
  })
})
