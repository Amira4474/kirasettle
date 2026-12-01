import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/mockApi'
import { platformContext, renderApp } from '../../test/renderApp'
import type { PlatformTenant } from './types'

const staff = { id: 1, name: 'Amira', email: 'staff@kirasettle.test', role: 'platform_admin' }

function tenant(overrides: Partial<PlatformTenant> = {}): PlatformTenant {
  return {
    id: 'acme',
    name: 'Acme Mart',
    status: 'active',
    url: 'http://acme.localhost',
    database: 'tenant_acme',
    provisioning_error: null,
    created_at: '2026-11-30T10:00:00+00:00',
    updated_at: '2026-11-30T10:00:00+00:00',
    ...overrides,
  }
}

const page = <T,>(data: T[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, from: 1, to: data.length } })

/** Signed-in console with the given extra API routes. */
function consoleApi(routes: Parameters<typeof mockApi>[0]) {
  return mockApi({ '/api/v1/platform/auth/me': { body: { data: staff } }, ...routes })
}

/** Paths (with query strings) of every request sent so far. */
function requestedUrls(spy: ReturnType<typeof mockApi>): string[] {
  return spy.mock.calls.map(([input]) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    return url.pathname + url.search
  })
}

describe('Platform overview', () => {
  it('shows tenant counts and recent activity', async () => {
    consoleApi({
      '/api/v1/platform/overview': {
        body: {
          data: {
            tenants: { total: 3, active: 2, suspended: 1, failed: 0, provisioning: 0 },
            recent_tenants: [tenant()],
            recent_activity: [
              { id: 1, action: 'tenant.created', tenant_id: 'acme', admin: null, meta: null, created_at: '2026-11-30T10:00:00+00:00' },
            ],
          },
        },
      },
      '/api/v1/health': { body: { status: 'ok', app: 'KiraSettle', environment: 'testing', checks: { database: 'ok' }, timestamp: '2026-11-30T10:00:00+00:00' } },
    })
    renderApp(platformContext, '/')

    const allShops = await screen.findByText('All shops')
    expect(allShops.nextElementSibling).toHaveTextContent('3')
    expect(screen.getByText('Created shop')).toBeInTheDocument()
    expect(screen.getByText(/System \(command line\)/)).toBeInTheDocument()
  })
})

describe('Tenants page', () => {
  it('lists tenants and searches after typing pauses', async () => {
    const fetchSpy = consoleApi({ '/api/v1/platform/tenants': { body: page([tenant(), tenant({ id: 'bravo', name: 'Bravo Bazaar', status: 'suspended' })]) } })
    const router = renderApp(platformContext, '/tenants')
    const user = userEvent.setup()

    const table = await screen.findByRole('table', { name: 'Tenants' })
    expect(within(table).getByRole('link', { name: 'Acme Mart' })).toHaveAttribute('href', '/tenants/acme')
    expect(within(table).getByText('Suspended')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Search'), 'bra')

    // The URL updates immediately; the request only once typing pauses (one request, not three).
    expect(router.state.location.search).toBe('?search=bra')
    await waitFor(() => expect(requestedUrls(fetchSpy)).toContain('/api/v1/platform/tenants?page=1&search=bra'))
    expect(requestedUrls(fetchSpy).filter((url) => url.includes('search=b'))).toHaveLength(1)
  })

  it('creates a shop and shows the admin password once', async () => {
    consoleApi({
      'GET /api/v1/platform/tenants': { body: page([]) },
      'POST /api/v1/platform/tenants': {
        status: 201,
        body: { data: tenant({ id: 'corner', name: 'Corner Shop', url: 'http://corner.localhost' }), admin: { email: 'ali@corner.test', password: 'S3cretGenerated1' } },
      },
    })
    renderApp(platformContext, '/tenants')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New shop' }))
    await user.type(screen.getByLabelText('Shop name'), 'Corner Shop')
    await user.type(screen.getByLabelText('Shop address'), 'corner')
    expect(screen.getByText('The shop will open at http://corner.localhost')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Admin name'), 'Ali')
    await user.type(screen.getByLabelText('Admin email'), 'ali@corner.test')
    await user.click(screen.getByRole('button', { name: 'Create shop' }))

    expect(await screen.findByRole('heading', { name: 'Shop created' })).toBeInTheDocument()
    expect(screen.getByText('S3cretGenerated1')).toBeInTheDocument()
    expect(screen.getByText('Shop "Corner Shop" is ready.')).toBeInTheDocument() // toast
  })

  it('shows server validation errors on the right field', async () => {
    consoleApi({
      'GET /api/v1/platform/tenants': { body: page([]) },
      'POST /api/v1/platform/tenants': {
        status: 422,
        body: { message: 'The shop address has already been taken.', errors: { id: ['The shop address has already been taken.'] } },
      },
    })
    renderApp(platformContext, '/tenants')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New shop' }))
    await user.type(screen.getByLabelText('Shop name'), 'Acme again')
    await user.type(screen.getByLabelText('Shop address'), 'acme')
    await user.type(screen.getByLabelText('Admin name'), 'A')
    await user.type(screen.getByLabelText('Admin email'), 'a@acme.test')
    await user.click(screen.getByRole('button', { name: 'Create shop' }))

    expect(await screen.findByText('The shop address has already been taken.')).toBeInTheDocument()
    expect(screen.getByLabelText('Shop address')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('Tenant detail', () => {
  it('suspends an active shop', async () => {
    const fetchSpy = consoleApi({
      '/api/v1/platform/tenants/acme': { body: { data: tenant() } },
      '/api/v1/platform/audit-logs': { body: page([]) },
      'POST /api/v1/platform/tenants/acme/suspend': { body: { data: tenant({ status: 'suspended' }) } },
    })
    renderApp(platformContext, '/tenants/acme')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Suspend' }))

    expect(await screen.findByText('Acme Mart is suspended.')).toBeInTheDocument()
    expect(requestedUrls(fetchSpy)).toContain('/api/v1/platform/tenants/acme/suspend')
  })

  it('asks to suspend before deleting an active shop', async () => {
    consoleApi({ '/api/v1/platform/tenants/acme': { body: { data: tenant() } }, '/api/v1/platform/audit-logs': { body: page([]) } })
    renderApp(platformContext, '/tenants/acme')

    expect(await screen.findByText('Suspend the shop before deleting it.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete shop' })).not.toBeInTheDocument()
  })

  it('deletes a suspended shop only after typing its address', async () => {
    consoleApi({
      'GET /api/v1/platform/tenants/acme': { body: { data: tenant({ status: 'suspended' }) } },
      'GET /api/v1/platform/tenants': { body: page([]) },
      '/api/v1/platform/audit-logs': { body: page([]) },
      'DELETE /api/v1/platform/tenants/acme': { status: 204 },
    })
    const router = renderApp(platformContext, '/tenants/acme')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Delete shop' }))
    const confirmButton = screen.getByRole('button', { name: 'Delete permanently' })
    expect(confirmButton).toBeDisabled()

    await user.type(screen.getByLabelText('Type "acme" to confirm'), 'acme')
    expect(confirmButton).toBeEnabled()
    await user.click(confirmButton)

    expect(await screen.findByText('Acme Mart was deleted.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tenants')
  })
})

describe('Migrations page', () => {
  it('shows pending migrations and runs them for one shop', async () => {
    const fetchSpy = consoleApi({
      '/api/v1/platform/migrations/status': {
        body: { data: [{ tenant_id: 'acme', name: 'Acme Mart', status: 'active', pending: ['2026_12_01_000100_add_role'] }] },
      },
      '/api/v1/platform/migrations/runs': { body: page([]) },
      'POST /api/v1/platform/migrations/run': {
        body: { data: [{ id: 1, tenant_id: 'acme', status: 'succeeded', output: 'DONE', admin: null, started_at: '2026-12-01T10:00:00+00:00', finished_at: '2026-12-01T10:00:01+00:00' }] },
      },
    })
    renderApp(platformContext, '/migrations')
    const user = userEvent.setup()

    expect(await screen.findByText('2026_12_01_000100_add_role')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Run 1 pending' }))

    expect(await screen.findByText('Migrations ran for 1 shop(s).')).toBeInTheDocument()
    const runCall = fetchSpy.mock.calls.find(([input]) => input instanceof Request && input.url.endsWith('/migrations/run'))
    const request = runCall?.[0] as Request
    expect(await request.clone().json()).toEqual({ tenant_ids: ['acme'] })
  })
})
