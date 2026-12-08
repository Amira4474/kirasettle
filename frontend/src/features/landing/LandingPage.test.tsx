import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildSubdomainUrl } from '../../app/appContext'
import { accessibilityViolations } from '../../test/axe'
import { landingContext, renderApp } from '../../test/renderApp'
import { buildShopLoginUrl } from './shopSignIn'

function mockLocationAssign() {
  const assign = vi.fn()
  vi.stubGlobal('location', { ...window.location, assign, protocol: 'http:', port: '' })
  return assign
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Landing page (localhost)', () => {
  it('is the KiraSettle website, not a login form', () => {
    renderApp(landingContext)

    expect(screen.getByRole('heading', { level: 1, name: /every sale counted/i })).toBeInTheDocument()
    for (const section of [
      'Everything between the shelf and the receipt',
      'See it before you sell with it',
      'Follow one item through the shop',
      'One price per shop. No surprises.',
      'Before you ask',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name: section })).toBeInTheDocument()
    }
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
  })

  it('offers shop admin and staff sign-in, but no visible platform admin button', () => {
    renderApp(landingContext)

    const header = screen.getByRole('banner')
    expect(within(header).getAllByRole('button', { name: 'Shop admin sign in' }).length).toBeGreaterThan(0)
    expect(within(header).getAllByRole('button', { name: 'Staff sign in' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Sign in as shop admin' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in as staff' })).toBeInTheDocument()
    expect(screen.queryByText(/platform/i)).not.toBeInTheDocument()
  })

  it('hides the platform console as an icon link in the footer', () => {
    renderApp(landingContext)

    const link = within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Console' })
    expect(link).toHaveAttribute('href', buildSubdomainUrl('admin', 'localhost', window.location))
    expect(link).toHaveTextContent('')
  })

  it('requires a shop code before going to the shop login', async () => {
    const assign = mockLocationAssign()
    renderApp(landingContext)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Sign in as staff' }))
    const dialog = screen.getByRole('dialog', { name: 'Staff sign-in' })
    await user.click(within(dialog).getByRole('button', { name: 'Continue' }))

    expect(within(dialog).getByText('Enter your shop code.')).toBeInTheDocument()
    expect(assign).not.toHaveBeenCalled()

    await user.type(within(dialog).getByLabelText('Shop code'), 'Not a shop!')
    await user.click(within(dialog).getByRole('button', { name: 'Continue' }))
    expect(within(dialog).getByText(/lowercase letters, numbers and hyphens/)).toBeInTheDocument()
    expect(assign).not.toHaveBeenCalled()
  })

  it.each([
    ['Sign in as shop admin', 'Shop admin sign-in', 'admin'],
    ['Sign in as staff', 'Staff sign-in', 'staff'],
  ] as const)('"%s" sends the user to their shop login page', async (button, dialogTitle, role) => {
    const assign = mockLocationAssign()
    renderApp(landingContext)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: button }))
    const dialog = screen.getByRole('dialog', { name: dialogTitle })
    await user.type(within(dialog).getByLabelText('Shop code'), ' Acme-Mart ')
    await user.click(within(dialog).getByRole('button', { name: 'Continue' }))

    expect(assign).toHaveBeenCalledWith(`http://acme-mart.localhost/login?as=${role}`)
  })

  it('switches the tour screenshot and the pricing period', async () => {
    renderApp(landingContext)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Stock ledger' }))
    expect(screen.getByRole('button', { name: 'Stock ledger' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Every stock change, explained')).toBeInTheDocument()

    const niaga = screen.getByRole('article', { name: 'Niaga' })
    expect(within(niaga).getByText('129')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /yearly/i }))
    expect(within(niaga).getByText('103')).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    renderApp(landingContext)
    expect(await accessibilityViolations()).toEqual([])
  })
})

describe('buildShopLoginUrl', () => {
  it('keeps the port', () => {
    expect(buildShopLoginUrl('acme', 'admin', 'localhost', { protocol: 'http:', port: '5173' })).toBe(
      'http://acme.localhost:5173/login?as=admin',
    )
  })
})
