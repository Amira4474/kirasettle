import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { accessibilityViolations } from '../../test/axe'
import { acmeCashier, acmeTenant, mockApi } from '../../test/mockApi'
import { platformContext, renderApp, tenantContext } from '../../test/renderApp'

const platformAdmin = { id: 1, name: 'Platform Staff', email: 'staff@kirasettle.test', role: 'platform_admin' }

function signedInApi(passwordResponse: { status?: number; body?: unknown } = { status: 204 }) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { body: { data: acmeCashier } },
    'PUT /api/v1/auth/password': passwordResponse,
  })
}

async function openDialog() {
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Change password' }))
  return { user, dialog: await screen.findByRole('dialog', { name: 'Change password' }) }
}

async function fill(user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement, current: string, next: string, confirm = next) {
  const scope = within(dialog)
  await user.type(scope.getByLabelText('Current password'), current)
  await user.type(scope.getByLabelText('New password'), next)
  await user.type(scope.getByLabelText('Confirm new password'), confirm)
  await user.click(scope.getByRole('button', { name: 'Change password' }))
}

function passwordCalls(spy: ReturnType<typeof mockApi>) {
  return spy.mock.calls.filter(([input, init]) => {
    const request = input instanceof Request ? input : undefined
    return (request?.url ?? String(input)).includes('/password') && (request?.method ?? init?.method) === 'PUT'
  })
}

describe('Change password', () => {
  it('lets any signed-in user change their own password', async () => {
    const spy = signedInApi()
    renderApp(tenantContext, '/')
    const { user, dialog } = await openDialog()

    expect(await accessibilityViolations(dialog)).toEqual([])
    await fill(user, dialog, 'given-by-admin-1', 'my-own-secret-2')

    expect(await screen.findByText('Your password has been changed.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(passwordCalls(spy)).toHaveLength(1)
  })

  it('checks the new password in the browser first', async () => {
    const spy = signedInApi()
    renderApp(tenantContext, '/')
    const { user, dialog } = await openDialog()

    await fill(user, dialog, 'given-by-admin-1', 'short', 'shorter')

    expect(await within(dialog).findByText('Use at least 8 characters.')).toBeInTheDocument()
    expect(within(dialog).getByText('The two new passwords do not match.')).toBeInTheDocument()
    expect(passwordCalls(spy)).toHaveLength(0)
  })

  it("shows the server's message when the current password is wrong", async () => {
    signedInApi({
      status: 422,
      body: { message: 'Your current password is incorrect.', errors: { current_password: ['Your current password is incorrect.'] } },
    })
    renderApp(tenantContext, '/')
    const { user, dialog } = await openDialog()

    await fill(user, dialog, 'wrong-guess-1', 'my-own-secret-2')

    expect(await within(dialog).findByText('Your current password is incorrect.')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Current password')).toHaveAttribute('aria-invalid', 'true')
  })

  it('is available in the platform console too', async () => {
    const spy = mockApi({
      '/api/v1/platform/auth/me': { body: { data: platformAdmin } },
      '/api/v1/platform/overview': { body: { data: {} } },
      'PUT /api/v1/platform/auth/password': { status: 204 },
    })
    renderApp(platformContext, '/')
    const { user, dialog } = await openDialog()

    await fill(user, dialog, 'platform-password-1', 'platform-password-2')

    expect(await screen.findByText('Your password has been changed.')).toBeInTheDocument()
    expect(passwordCalls(spy)).toHaveLength(1)
  })
})
