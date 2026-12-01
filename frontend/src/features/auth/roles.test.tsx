import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { filterNavigation } from '../../components/layout/navigation'
import { tenantNavigation } from '../../app/tenantRoutes'
import { acmeCashier, acmeTenant, mockApi } from '../../test/mockApi'
import { renderApp, tenantContext } from '../../test/renderApp'

describe('filterNavigation', () => {
  it('hides admin-only links and empty sections from cashiers', () => {
    const labels = (role: string) =>
      filterNavigation(tenantNavigation, role).flatMap((section) => section.items.map((item) => item.label))

    expect(labels('admin')).toEqual(expect.arrayContaining(['Users', 'Reports', 'Settings']))
    expect(labels('cashier')).not.toContain('Users')
    expect(labels('cashier')).not.toContain('Reports')
    expect(labels('cashier')).toContain('Point of Sale')

    // "Insights" only had admin links, so cashiers don't see the section at all.
    expect(filterNavigation(tenantNavigation, 'cashier').map((section) => section.title)).not.toContain('Insights')
  })
})

describe('Cashier access', () => {
  function signInAsCashier(path: string) {
    mockApi({
      '/api/v1/tenant': { body: { data: acmeTenant } },
      '/api/v1/auth/me': { body: { data: acmeCashier } },
    })
    renderApp(tenantContext, path)
  }

  it('does not show admin pages in the sidebar', async () => {
    signInAsCashier('/')

    await screen.findByRole('navigation', { name: 'Main' })
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Point of Sale' })).toBeInTheDocument()
  })

  it('shows "no access" when opening an admin page directly', async () => {
    signInAsCashier('/users')

    expect(await screen.findByText("You don't have access to this page")).toBeInTheDocument()
  })
})
