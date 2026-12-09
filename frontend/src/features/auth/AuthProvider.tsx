import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { http, toApiError } from '../../lib/http'
import * as authApi from './auth.api'
import { AuthContext, type AuthContextValue } from './authContext'
import type { ChangePasswordFormValues, LoginFormValues } from './schemas'
import type { AuthArea, AuthState } from './types'

interface AuthProviderProps {
  area: AuthArea
  children: ReactNode
}

/**
 * Owns "who is signed in" for one area of the app and shares it via Context.
 *
 * On mount it asks the API (GET .../auth/me) whether the session cookie
 * still belongs to someone. The cookie itself is HttpOnly: JavaScript cannot
 * read it, which is exactly what protects it from XSS. Asking the server is
 * the only way to know.
 */
export function AuthProvider({ area, children }: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  // 1. Initial check: is this browser already signed in?
  useEffect(() => {
    const controller = new AbortController()

    authApi
      .fetchCurrentUser(area, controller.signal)
      .then((user) => setState(user ? { status: 'authenticated', user } : { status: 'guest' }))
      .catch(() => {
        // Server unreachable: treat as signed out; the login page will show the error on submit.
        if (!controller.signal.aborted) setState({ status: 'guest' })
      })

    return () => controller.abort()
  }, [area])

  // 2. Session expiry: if ANY API call answers 401 later (session timed out,
  //    password changed elsewhere), switch to guest. RequireAuth then sends
  //    the user to the login page. The cleanup removes the interceptor again.
  useEffect(() => {
    const interceptorId = http.interceptors.response.use(undefined, (error: unknown) => {
      if (toApiError(error).status === 401) {
        setState({ status: 'guest' })
      }
      return Promise.reject(error)
    })

    return () => http.interceptors.response.eject(interceptorId)
  }, [])

  /*
   * useCallback keeps the same function object between renders (until `area`
   * changes). Together with useMemo below, consumers of the context only
   * re-render when the auth state actually changes, not on every render here.
   */
  const login = useCallback(
    async (credentials: LoginFormValues) => {
      const user = await authApi.login(area, credentials)
      setState({ status: 'authenticated', user })
    },
    [area],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout(area)
    } finally {
      // Even if the request fails (e.g. the session had already expired),
      // the user asked to sign out, so the UI should show them signed out.
      setState({ status: 'guest' })
    }
  }, [area])

  const changePassword = useCallback((values: ChangePasswordFormValues) => authApi.changePassword(area, values), [area])

  const value = useMemo<AuthContextValue>(
    () => ({ state, login, logout, changePassword }),
    [state, login, logout, changePassword],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
