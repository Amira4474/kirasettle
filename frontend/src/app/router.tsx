import { createBrowserRouter, type RouteObject } from 'react-router'
import { RouteErrorPage } from '../components/shared/RouteErrorPage'
import { LandingPage } from '../features/landing/LandingPage'
import { UnknownHostPage } from '../features/landing/UnknownHostPage'
import { assertNever } from '../utils/assertNever'
import type { AppContext } from './appContext'
import { createPlatformRoutes } from './platformRoutes'
import { createTenantRoutes } from './tenantRoutes'

/**
 * Picks the route tree for the current context. Because AppContext is a
 * discriminated union, TypeScript narrows `context` inside each case, which
 * is why `context.tenantSlug` is allowed only in the 'tenant' case.
 */
export function getRoutes(context: AppContext, centralDomain: string): RouteObject[] {
  switch (context.kind) {
    case 'platform':
      return createPlatformRoutes(centralDomain)
    case 'tenant':
      return createTenantRoutes(context.tenantSlug, centralDomain)
    case 'landing':
      return [{ path: '*', element: <LandingPage centralDomain={centralDomain} />, errorElement: <RouteErrorPage /> }]
    case 'unknown':
      return [{ path: '*', element: <UnknownHostPage hostname={context.hostname} centralDomain={centralDomain} /> }]
    default:
      // If a new AppContext variant is added and not handled above, this line stops compiling.
      return assertNever(context)
  }
}

/** Created once at startup (in main.tsx), never inside a component's render. */
export function createAppRouter(context: AppContext, centralDomain: string) {
  return createBrowserRouter(getRoutes(context, centralDomain))
}
