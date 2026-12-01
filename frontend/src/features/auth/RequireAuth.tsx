import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from './authContext'

/** Where the user wanted to go before being sent to /login (read by LoginPage). */
export interface LoginRedirectState {
  from: string
}

/**
 * Renders its children only for signed-in users. Guests are redirected to
 * /login, carrying the page they asked for, so login can send them back.
 *
 * This is a UX guard, not security: the API checks every request itself.
 * Hiding a page in React never protects data.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { state } = useAuth()
  const location = useLocation()

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 text-sm text-slate-500">
        <Spinner /> Checking your session…
      </div>
    )
  }

  if (state.status === 'guest') {
    const redirectState: LoginRedirectState = { from: location.pathname + location.search }
    // <Navigate> is the component version of a redirect. `replace` swaps the
    // history entry, so "Back" doesn't return to the page that bounced you.
    return <Navigate to="/login" replace state={redirectState} />
  }

  return children
}
