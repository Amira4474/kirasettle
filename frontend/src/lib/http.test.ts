import { describe, expect, it, vi } from 'vitest'
import { mockApi } from '../test/mockApi'
import { http, toApiError } from './http'

describe('toApiError', () => {
  it('reads status, code and message from a Laravel error response', async () => {
    mockApi({ '/api/v1/tenant': { status: 403, body: { message: 'Suspended.', code: 'tenant_suspended' } } })

    const error = await http.get('/tenant').catch((e: unknown) => e)

    expect(toApiError(error)).toEqual({ status: 403, code: 'tenant_suspended', message: 'Suspended.' })
  })

  it('handles plain errors and non-errors', () => {
    expect(toApiError(new Error('Boom'))).toEqual({ message: 'Boom' })
    expect(toApiError('a string was thrown')).toEqual({ message: 'Unknown error' })
  })
})

describe('CSRF refresh', () => {
  it('fetches a new CSRF cookie and retries once after a 419', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({ message: 'CSRF token mismatch.' }, { status: 419 })) // the request
      .mockResolvedValueOnce(new Response(null, { status: 204 })) // /sanctum/csrf-cookie
      .mockResolvedValueOnce(Response.json({ ok: true })) // the retry

    const response = await http.post('/auth/logout')

    expect(response.data).toEqual({ ok: true })
    const urls = fetchSpy.mock.calls.map(([input]) => new URL(input instanceof Request ? input.url : String(input)).pathname)
    expect(urls).toEqual(['/api/v1/auth/logout', '/sanctum/csrf-cookie', '/api/v1/auth/logout'])
  })

  it('gives up after one retry', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      String(input instanceof Request ? input.url : input).includes('csrf-cookie')
        ? new Response(null, { status: 204 })
        : Response.json({ message: 'CSRF token mismatch.' }, { status: 419 }),
    )

    await expect(http.post('/auth/logout')).rejects.toMatchObject({ response: { status: 419 } })
  })
})
