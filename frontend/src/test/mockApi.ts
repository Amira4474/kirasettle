import { vi } from 'vitest'

interface MockResponse {
  status?: number
  /** JSON body. Omit for an empty response (e.g. 204 No Content). */
  body?: unknown
}

/** Keys are "/path" (any method) or "METHOD /path", e.g. "POST /api/v1/auth/login". */
type Routes = Record<string, MockResponse>

/**
 * Replaces fetch() for one test with canned JSON responses.
 *
 *   mockApi({ '/api/v1/tenant': { body: { data: tenant } } })
 *
 * The real axios instance still runs (base URL, CSRF, interceptors), only the
 * network is fake. Unknown paths answer 404 so a forgotten mock fails loudly.
 * setup.ts restores the real fetch after each test. The returned spy records
 * every call, e.g. to assert that a request was sent.
 */
export function mockApi(routes: Routes) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const request = input instanceof Request ? input : undefined
    const url = new URL(request?.url ?? String(input), 'http://localhost')
    const method = (request?.method ?? init?.method ?? 'GET').toUpperCase()
    const route = routes[`${method} ${url.pathname}`] ?? routes[url.pathname]

    if (!route) {
      return Response.json({ message: `No mock for ${method} ${url.pathname}` }, { status: 404 })
    }

    const status = route.status ?? 200
    return route.body === undefined ? new Response(null, { status }) : Response.json(route.body, { status })
  })
}

/** Common fixtures. */
export const acmeTenant = { id: 'acme', name: 'Acme Mart', status: 'active', currency: 'MYR', timezone: 'Asia/Kuala_Lumpur' }
export const acmeAdmin = { id: 1, name: 'Acme Owner', email: 'owner@acme.test', role: 'admin' }
export const acmeCashier = { id: 2, name: 'Siti Cashier', email: 'cashier@acme.test', role: 'cashier' }
