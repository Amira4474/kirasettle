import { ensureCsrfCookie, http, toApiError } from '../../lib/http'
import type { ResourceResponse } from '../../types/api'
import type { ChangePasswordFormValues, LoginFormValues } from './schemas'
import type { AuthArea, AuthUser } from './types'

/** Same endpoints, different prefix: /api/v1/auth/... vs /api/v1/platform/auth/... */
const basePath: Record<AuthArea, string> = {
  tenant: '/auth',
  platform: '/platform/auth',
}

/** The signed-in user, or null if the session isn't signed in (HTTP 401). */
export async function fetchCurrentUser(area: AuthArea, signal?: AbortSignal): Promise<AuthUser | null> {
  try {
    const response = await http.get<ResourceResponse<AuthUser>>(`${basePath[area]}/me`, { signal })
    return response.data.data
  } catch (error) {
    if (toApiError(error).status === 401) return null
    throw error
  }
}

export async function login(area: AuthArea, credentials: LoginFormValues): Promise<AuthUser> {
  // The browser may not have an XSRF-TOKEN cookie yet (first visit).
  await ensureCsrfCookie()
  const response = await http.post<ResourceResponse<AuthUser>>(`${basePath[area]}/login`, credentials)
  return response.data.data
}

/** Changes the signed-in user's own password. This session stays signed in; others are signed out. */
export async function changePassword(area: AuthArea, values: ChangePasswordFormValues): Promise<void> {
  await http.put(`${basePath[area]}/password`, values)
}

export async function logout(area: AuthArea): Promise<void> {
  await http.post(`${basePath[area]}/logout`)
}
