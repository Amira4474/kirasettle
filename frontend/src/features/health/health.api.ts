import { http } from '../../lib/http'
import type { HealthResponse } from './types'

/**
 * Calls the Laravel health endpoint (GET /api/v1/health).
 *
 * axios throws for any non-2xx status by default. A 503 here still carries a
 * valid health body ("degraded"), so validateStatus accepts it as a response.
 */
export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  // The generic <HealthResponse> types `response.data`. Like `as`, it is a
  // promise to TypeScript, not a runtime check (Zod comes in Milestone 4).
  const response = await http.get<HealthResponse>('/health', {
    signal,
    validateStatus: (status) => status === 200 || status === 503,
  })

  return response.data
}
