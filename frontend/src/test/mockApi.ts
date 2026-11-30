import { vi } from 'vitest'

type Routes = Record<string, { status?: number; body: unknown }>

/**
 * Replaces fetch() for one test with canned JSON responses, keyed by URL path.
 *
 *   mockApi({ '/api/v1/tenant': { body: { data: tenant } } })
 *
 * The real axios instance still runs (base URL, error handling), only the
 * network is fake. Unknown paths answer 404 so a forgotten mock fails loudly.
 * setup.ts restores the real fetch after each test.
 */
export function mockApi(routes: Routes) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input), 'http://localhost')
    const route = routes[url.pathname]

    if (!route) {
      return Response.json({ message: `No mock for ${url.pathname}` }, { status: 404 })
    }

    return Response.json(route.body, { status: route.status ?? 200 })
  })
}
