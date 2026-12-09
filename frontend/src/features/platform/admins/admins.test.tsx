import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../../test/mockApi'
import { platformContext, renderApp } from '../../../test/renderApp'
import { describeAction } from '../audit/describeAction'
import type { PlatformAdminAccount } from '../types'

const me: PlatformAdminAccount = { id: 1, name: 'Amira', email: 'staff@kirasettle.test', is_active: true, created_at: '2026-12-01T09:00:00+00:00' }
const aisyah: PlatformAdminAccount = { id: 2, name: 'Aisyah', email: 'aisyah@kirasettle.test', is_active: true, created_at: '2026-12-05T09:00:00+00:00' }
const page = <T,>(data: T[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 20, total: data.length, from: 1, to: data.length } })

function adminsApi(routes: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    '/api/v1/platform/auth/me': { body: { data: { ...me, role: 'platform_admin' } } },
    'GET /api/v1/platform/admins': { body: page([me, aisyah]) },
    ...routes,
  })
}

/** JSON body of the first request sent with `method`. */
async function sentBody(spy: ReturnType<typeof mockApi>, method: string): Promise<unknown> {
  const request = spy.mock.calls.map(([input]) => input).find((input): input is Request => input instanceof Request && input.method === method)
  return request?.clone().json()
}

describe('Platform admins page', () => {
  it('is in the sidebar and lists the admins', async () => {
    adminsApi()
    renderApp(platformContext, '/admins')

    expect(await screen.findByRole('link', { name: 'Platform admins' })).toHaveAttribute('href', '/admins')
    const table = await screen.findByRole('table', { name: 'Platform admins' })
    expect(within(table).getByText('aisyah@kirasettle.test')).toBeInTheDocument()
    expect(within(table).getByText('(you)')).toBeInTheDocument()
  })

  it('adds an admin and shows their password once', async () => {
    const spy = adminsApi({
      'POST /api/v1/platform/admins': { status: 201, body: { data: { ...aisyah, id: 3, name: 'Kumar', email: 'kumar@kirasettle.test' }, password: 'Gen3ratedPassw0rd' } },
    })
    renderApp(platformContext, '/admins')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Add platform admin' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Name'), 'Kumar')
    await user.type(dialog.getByLabelText('Email'), 'kumar@kirasettle.test')
    await user.click(dialog.getByRole('button', { name: 'Add admin' }))

    expect(await dialog.findByText('Gen3ratedPassw0rd')).toBeInTheDocument()
    expect(dialog.getByRole('heading', { name: 'Platform admin added' })).toBeInTheDocument()
    // A new admin is always active: is_active is not sent (the API refuses it).
    expect(await sentBody(spy, 'POST')).toEqual({ name: 'Kumar', email: 'kumar@kirasettle.test' })
  })

  it('shows a server error such as an email already in use', async () => {
    adminsApi({
      'POST /api/v1/platform/admins': { status: 422, body: { message: 'Invalid.', errors: { email: ['The email has already been taken.'] } } },
    })
    renderApp(platformContext, '/admins')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Add platform admin' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Name'), 'Copy')
    await user.type(dialog.getByLabelText('Email'), 'aisyah@kirasettle.test')
    await user.click(dialog.getByRole('button', { name: 'Add admin' }))

    expect(await dialog.findByText('The email has already been taken.')).toBeInTheDocument()
  })

  it('deactivates another admin', async () => {
    const spy = adminsApi({ 'PUT /api/v1/platform/admins/2': { body: { data: { ...aisyah, is_active: false } } } })
    renderApp(platformContext, '/admins')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Edit Aisyah' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByLabelText('Active'))
    await user.click(dialog.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Aisyah saved.')).toBeInTheDocument()
    expect(await sentBody(spy, 'PUT')).toEqual({ name: 'Aisyah', email: 'aisyah@kirasettle.test', is_active: false })
  })

  it('does not let you deactivate yourself or reset your own password', async () => {
    adminsApi()
    renderApp(platformContext, '/admins')
    const user = userEvent.setup()

    await screen.findByText('(you)')
    expect(screen.queryByRole('button', { name: 'Reset password for Amira' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Edit Amira' }))

    expect(within(await screen.findByRole('dialog')).getByLabelText('Active')).toBeDisabled()
  })

  it('resets another admin’s password after confirmation', async () => {
    adminsApi({ 'POST /api/v1/platform/admins/2/reset-password': { body: { data: { password: 'Fr3shPassw0rd' } } } })
    renderApp(platformContext, '/admins')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Reset password for Aisyah' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText(/signed out everywhere/)).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Reset password' }))

    expect(await dialog.findByText('Fr3shPassw0rd')).toBeInTheDocument()
  })

  it('still offers Change password for your own account', async () => {
    adminsApi()
    renderApp(platformContext, '/admins')

    expect(await screen.findByRole('button', { name: 'Change password' })).toBeInTheDocument()
  })
})

describe('Audit wording for admin changes', () => {
  it('names the admin who was affected', () => {
    const entry = { id: 1, tenant_id: null, admin: null, created_at: '2026-12-09T09:00:00+00:00' }

    expect(describeAction({ ...entry, action: 'platform_admin.deactivated', meta: { admin_id: 2, name: 'Aisyah', email: 'aisyah@kirasettle.test' } }))
      .toBe('Deactivated platform admin Aisyah')
    expect(describeAction({ ...entry, action: 'tenant.suspended', meta: { name: 'not used' } })).toBe('Suspended shop')
  })
})
