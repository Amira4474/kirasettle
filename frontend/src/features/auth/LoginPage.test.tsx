import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { acmeAdmin, acmeTenant, mockApi } from '../../test/mockApi'
import { platformContext, renderApp, tenantContext } from '../../test/renderApp'

/** API for a visitor who is not signed in yet. */
function guestApi(loginResponse: { status?: number; body?: unknown }) {
  return mockApi({
    '/api/v1/tenant': { body: { data: acmeTenant } },
    '/api/v1/auth/me': { status: 401, body: { message: 'Unauthenticated.' } },
    '/sanctum/csrf-cookie': { status: 204 },
    'POST /api/v1/auth/login': loginResponse,
  })
}

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('Tenant login', () => {
  it('sends guests to the login page, titled with the shop name', async () => {
    guestApi({ body: {} })
    const router = renderApp(tenantContext, '/products')

    expect(await screen.findByRole('heading', { name: 'Sign in to Acme Mart' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('shows the shop code and the role picked on the website', async () => {
    guestApi({ body: {} })
    renderApp(tenantContext, '/login?as=admin')

    expect(await screen.findByText('Shop admin sign-in.')).toBeInTheDocument()
    expect(screen.getByText('acme')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /not your shop/i })).toBeInTheDocument()
  })

  it('validates in the browser before calling the API', async () => {
    const fetchSpy = guestApi({ body: {} })
    renderApp(tenantContext, '/login')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    const loginCalls = fetchSpy.mock.calls.filter(([input]) => String(input instanceof Request ? input.url : input).includes('/auth/login'))
    expect(loginCalls).toHaveLength(0)
  })

  it('signs in and returns to the page the user asked for', async () => {
    guestApi({ body: { data: acmeAdmin } })
    const router = renderApp(tenantContext, '/products')

    await fillAndSubmit('owner@acme.test', 'correct-horse-battery')

    expect(await screen.findByRole('heading', { level: 1, name: 'Products' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/products')
    expect(screen.getByText('Acme Owner')).toBeInTheDocument()
  })

  it("shows the server's validation message on the email field", async () => {
    guestApi({
      status: 422,
      body: {
        message: 'These credentials do not match our records.',
        errors: { email: ['These credentials do not match our records.'] },
      },
    })
    renderApp(tenantContext, '/login')

    await fillAndSubmit('owner@acme.test', 'wrong-password')

    expect(await screen.findByText('These credentials do not match our records.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows a form-level error for unexpected failures', async () => {
    guestApi({ status: 500, body: { message: 'Server Error' } })
    renderApp(tenantContext, '/login')

    await fillAndSubmit('owner@acme.test', 'correct-horse-battery')

    expect(await screen.findByRole('alert')).toHaveTextContent('Server Error')
  })
})

describe('Sign out', () => {
  it('returns to the login page', async () => {
    mockApi({
      '/api/v1/tenant': { body: { data: acmeTenant } },
      '/api/v1/auth/me': { body: { data: acmeAdmin } },
      'POST /api/v1/auth/logout': { status: 204 },
    })
    const router = renderApp(tenantContext, '/')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { name: 'Sign in to Acme Mart' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })
})

describe('Platform login', () => {
  it('uses the platform endpoints', async () => {
    mockApi({
      '/api/v1/platform/auth/me': { status: 401, body: { message: 'Unauthenticated.' } },
      '/sanctum/csrf-cookie': { status: 204 },
      'POST /api/v1/platform/auth/login': {
        body: { data: { id: 1, name: 'Amira', email: 'staff@kirasettle.test', role: 'platform_admin' } },
      },
    })
    renderApp(platformContext, '/')

    expect(await screen.findByRole('heading', { name: 'Platform console' })).toBeInTheDocument()
    await fillAndSubmit('staff@kirasettle.test', 'platform-password')

    expect(await screen.findByRole('heading', { name: 'Platform overview' })).toBeInTheDocument()
    expect(screen.getByText('Platform admin')).toBeInTheDocument()
  })

  it('links back to the website', async () => {
    mockApi({ '/api/v1/platform/auth/me': { status: 401, body: { message: 'Unauthenticated.' } } })
    renderApp(platformContext, '/login')

    const link = await screen.findByRole('link', { name: 'Back to KiraSettle website' })
    expect(link.getAttribute('href')).toMatch(/^http:\/\/localhost(:\d+)?\/$/)
  })
})
