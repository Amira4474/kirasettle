import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { getRoutes } from '../../app/router'
import { mockApi } from '../../test/mockApi'

/**
 * createMemoryRouter keeps the URL in memory instead of the browser address
 * bar, so a test can start on any path. We render the real tenant routes.
 */
async function renderTenantAppAt(path: string) {
  const routes = getRoutes({ kind: 'tenant', tenantSlug: 'acme' }, 'localhost')
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  // TenantGate loads the tenant first; wait until the layout has appeared.
  await screen.findByRole('navigation', { name: 'Main' })
  return router
}

describe('AppLayout with tenant routes', () => {
  beforeEach(() => {
    mockApi({ '/api/v1/tenant': { body: { data: { id: 'acme', name: 'Acme Mart', status: 'active' } } } })
  })

  it('shows the shop name from the API', async () => {
    await renderTenantAppAt('/products')

    expect(screen.getByText('Acme Mart')).toBeInTheDocument()
  })

  it('marks the link for the current page as active', async () => {
    await renderTenantAppAt('/products')

    expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('aria-current', 'page')
    // "/" uses `end`, so Dashboard must NOT be active on /products.
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current')
  })

  it('navigates when a sidebar link is clicked', async () => {
    const user = userEvent.setup()
    const router = await renderTenantAppAt('/products')

    await user.click(screen.getByRole('link', { name: 'Categories' }))

    expect(router.state.location.pathname).toBe('/categories')
    expect(screen.getByRole('heading', { level: 1, name: 'Categories' })).toBeInTheDocument()
  })

  it('opens and closes the mobile sidebar', async () => {
    const user = userEvent.setup()
    await renderTenantAppAt('/products')
    const menuButton = screen.getByRole('button', { name: 'Open navigation' })

    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await user.click(menuButton)
    expect(menuButton).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{Escape}')
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows a not-found page inside the layout for unknown paths', async () => {
    await renderTenantAppAt('/does-not-exist')

    expect(screen.getByText('Page not found')).toBeInTheDocument()
  })
})
