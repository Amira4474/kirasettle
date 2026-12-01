import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { mockApi } from '../../test/mockApi'
import { TenantGate } from './TenantGate'
import { useTenant } from './tenantContext'

/** A tiny component that reads the context, standing in for the real app. */
function ShowTenantName() {
  const tenant = useTenant()
  return <p>Welcome to {tenant.name}</p>
}

function renderGate() {
  // Since Milestone 10 TenantGate uses TanStack Query, so it needs a QueryClient.
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TenantGate tenantSlug="acme" centralDomain="localhost">
        <ShowTenantName />
      </TenantGate>
    </QueryClientProvider>,
  )
}

describe('TenantGate', () => {
  it('shows a loading state, then provides the tenant to its children', async () => {
    mockApi({ '/api/v1/tenant': { body: { data: { id: 'acme', name: 'Acme Mart', status: 'active' } } } })
    renderGate()

    expect(screen.getByText('Loading shop…')).toBeInTheDocument()
    expect(await screen.findByText('Welcome to Acme Mart')).toBeInTheDocument()
  })

  // Each row: API status + code → the heading the user should see.
  it.each([
    [404, 'tenant_not_found', 'Shop not found'],
    [403, 'tenant_suspended', 'Shop suspended'],
    [503, 'tenant_unavailable', 'Shop not available yet'],
    [500, undefined, 'Cannot reach KiraSettle'],
  ])('shows the right page for HTTP %i (%s)', async (status, code, heading) => {
    mockApi({ '/api/v1/tenant': { status, body: { message: 'Server says no', code } } })
    renderGate()

    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
    // The app itself must not render.
    expect(screen.queryByText(/Welcome to/)).not.toBeInTheDocument()
  })

  it('shows the error page when the network fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderGate()

    expect(await screen.findByRole('heading', { name: 'Cannot reach KiraSettle' })).toBeInTheDocument()
  })
})

describe('useTenant', () => {
  it('throws a clear error when used outside TenantGate', () => {
    // React logs the thrown error; silence it to keep test output clean.
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => render(<ShowTenantName />)).toThrow('useTenant() must be used inside <TenantGate>.')
  })
})
