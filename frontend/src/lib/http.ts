import axios from 'axios'

/**
 * The single HTTP client for talking to the Laravel API.
 *
 * Every feature's *.api.ts file uses this instance instead of calling
 * fetch/axios directly, so cross-cutting behaviour (base URL, cookies, CSRF,
 * and in Milestone 4 "session expired" handling) lives in one place.
 */
export const http = axios.create({
  // Same origin as the page (acme.localhost → acme.localhost/api/v1), which is
  // how the backend identifies the tenant. Written as an absolute URL because
  // the fetch adapter builds a Request object, and outside a browser (tests)
  // Request rejects relative URLs.
  baseURL: `${window.location.origin}/api/v1`,
  headers: { Accept: 'application/json' },
  // Send cookies (Laravel session) and echo the XSRF-TOKEN cookie as a header.
  // Needed for Sanctum SPA authentication in Milestone 4.
  withCredentials: true,
  withXSRFToken: true,
  // Use the browser's fetch() under the hood (instead of XMLHttpRequest).
  adapter: 'fetch',
})

/** The JSON error shape Laravel returns (validation errors and our tenant errors). */
export interface ApiErrorBody {
  message: string
  /** Machine-readable reason, e.g. "tenant_suspended". */
  code?: string
  /** Validation errors per field (HTTP 422). */
  errors?: Record<string, string[]>
}

export interface ApiError {
  /** HTTP status, or undefined if the server was never reached. */
  status?: number
  code?: string
  message: string
}

/**
 * Turns anything thrown by an API call into one predictable shape.
 *
 * `error` is `unknown` because JavaScript can throw anything. axios.isAxiosError()
 * is a *type guard*: inside the if-block TypeScript knows `error` is an AxiosError,
 * so `error.response?.data` is typed as ApiErrorBody.
 */
export function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return {
      status: error.response?.status,
      code: error.response?.data?.code,
      message: error.response?.data?.message ?? error.message,
    }
  }

  return { message: error instanceof Error ? error.message : 'Unknown error' }
}
