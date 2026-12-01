import axios from 'axios'

/**
 * The single HTTP client for talking to the Laravel API.
 *
 * Every feature's *.api.ts file uses this instance instead of calling
 * fetch/axios directly, so cross-cutting behaviour (base URL, cookies, CSRF,
 * "session expired" handling) lives in one place.
 */
export const http = axios.create({
  // Same origin as the page (acme.localhost → acme.localhost/api/v1), which is
  // how the backend identifies the tenant. Written as an absolute URL because
  // the fetch adapter builds a Request object, and outside a browser (tests)
  // Request rejects relative URLs.
  baseURL: `${window.location.origin}/api/v1`,
  headers: { Accept: 'application/json' },
  // Send cookies (Laravel session) and echo the XSRF-TOKEN cookie back as the
  // X-XSRF-TOKEN header on every request. That is how Sanctum's CSRF check passes.
  withCredentials: true,
  withXSRFToken: true,
  // Use the browser's fetch() under the hood (instead of XMLHttpRequest).
  adapter: 'fetch',
})

/**
 * Asks Laravel for a fresh XSRF-TOKEN cookie. Call before the first request
 * that changes something (login), when the browser may not have one yet.
 */
export async function ensureCsrfCookie(): Promise<void> {
  // /sanctum/csrf-cookie lives outside /api/v1, so override the base URL.
  await http.get('/sanctum/csrf-cookie', { baseURL: window.location.origin })
}

/*
 * Module augmentation: adds our own option to axios's config type, so
 * `csrfRetried` is type-checked like any built-in option (no `any` needed).
 * axios copies unknown options into each request's config, so the flag
 * survives into the retried request's error.config.
 */
declare module 'axios' {
  interface AxiosRequestConfig {
    /** Set on the one automatic retry after a 419, to prevent retry loops. */
    csrfRetried?: boolean
  }
}

/*
 * Interceptor: code that runs on every response before the caller sees it.
 *
 * Laravel answers 419 when the CSRF token is missing or expired (e.g. the tab
 * was open for hours). Fetch a new token and retry the request once. A second
 * 419 is passed on to the caller instead of retrying forever.
 */
http.interceptors.response.use(undefined, async (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 419 && error.config && !error.config.csrfRetried) {
    await ensureCsrfCookie()
    return http.request({ ...error.config, csrfRetried: true })
  }
  return Promise.reject(error)
})

/** The JSON error shape Laravel returns (validation errors and our own error codes). */
export interface ApiErrorBody {
  message: string
  /** Machine-readable reason, e.g. "tenant_suspended". */
  code?: string
  /** Validation errors per field (HTTP 422, and our 429 login lockout). */
  errors?: Record<string, string[]>
}

export interface ApiError {
  /** HTTP status, or undefined if the server was never reached. */
  status?: number
  code?: string
  message: string
  fieldErrors?: Record<string, string[]>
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
      fieldErrors: error.response?.data?.errors,
    }
  }

  return { message: error instanceof Error ? error.message : 'Unknown error' }
}
