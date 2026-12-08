import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import type { AppContext } from '../app/appContext'
import { getRoutes } from '../app/router'
import { ToastProvider } from '../components/shared/toast/ToastProvider'

/**
 * Renders the real app routes for a context ("which host am I on?") starting
 * at `path`, with the same providers as main.tsx. createMemoryRouter keeps the
 * URL in memory, so tests can start anywhere and inspect router.state.location.
 *
 * Each call gets a fresh QueryClient, so no cached data leaks between tests,
 * and no retries, so error states show immediately.
 */
export function renderApp(context: AppContext, path = '/') {
  const router = createMemoryRouter(getRoutes(context, 'localhost'), { initialEntries: [path] })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  )
  return router
}

export const tenantContext: AppContext = { kind: 'tenant', tenantSlug: 'acme' }
export const platformContext: AppContext = { kind: 'platform' }
export const landingContext: AppContext = { kind: 'landing' }
