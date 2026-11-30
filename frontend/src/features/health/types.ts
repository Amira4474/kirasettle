/**
 * Shape of GET /api/v1/health (see backend HealthController).
 *
 * A string-literal union like 'ok' | 'degraded' is stricter than `string`:
 * TypeScript rejects any other value and autocompletes the valid ones.
 */
export type HealthStatus = 'ok' | 'degraded'

export interface HealthResponse {
  status: HealthStatus
  app: string
  environment: string
  checks: {
    database: 'ok' | 'unreachable'
  }
  timestamp: string // ISO 8601, e.g. "2026-11-30T12:00:00+00:00"
}
