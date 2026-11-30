import { describe, expect, it } from 'vitest'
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
