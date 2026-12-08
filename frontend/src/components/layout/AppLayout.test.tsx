import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { acmeAdmin, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'

/** Render the tenant app signed in as the shop admin, and wait for the layout. */
async function renderSignedInAt(path: string) {
  const router = renderApp(tenantContext, path)
  await screen.findByRole('navigation', { name: 'Main' })
  return router
}

describe('AppLayout with tenant routes', () => {
  beforeEach(() => {
    mockApi({
      '/api/v1/tenant': { body: { data: acmeTenant } },
      '/api/v1/auth/me': { body: { data: acmeAdmin } },
    })
  })

  it('shows the shop name and the signed-in user', async () => {
    await renderSignedInAt('/products')

    expect(screen.getByText('Acme Mart')).toBeInTheDocument()
    expect(screen.getByText('Acme Owner')).toBeInTheDocument()
    expect(screen.getByText('Administrator')).toBeInTheDocument()
  })

  it('shows the app version from package.json in the header', async () => {
    await renderSignedInAt('/products')

    expect(screen.getByRole('banner')).toHaveTextContent(`v${__APP_VERSION__}`)
    expect(__APP_VERSION__).toMatch(/^\d+\.\d+\.\d+/)
  })

  it('marks the link for the current page as active', async () => {
    await renderSignedInAt('/products')

    expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('aria-current', 'page')
    // "/" uses `end`, so Dashboard must NOT be active on /products.
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current')
  })

  it('navigates when a sidebar link is clicked', async () => {
    const user = userEvent.setup()
    const router = await renderSignedInAt('/products')

    await user.click(screen.getByRole('link', { name: 'Categories' }))

    expect(router.state.location.pathname).toBe('/categories')
    expect(screen.getByRole('heading', { level: 1, name: 'Categories' })).toBeInTheDocument()
  })

  it('opens and closes the mobile sidebar', async () => {
    const user = userEvent.setup()
    await renderSignedInAt('/products')
    const menuButton = screen.getByRole('button', { name: 'Open navigation' })

    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await user.click(menuButton)
    expect(menuButton).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{Escape}')
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows a not-found page inside the layout for unknown paths', async () => {
    await renderSignedInAt('/does-not-exist')

    expect(screen.getByText('Page not found')).toBeInTheDocument()
  })
})
