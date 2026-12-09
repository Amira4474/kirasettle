import { createContext, useContext } from 'react'
import type { ChangePasswordFormValues, LoginFormValues } from './schemas'
import type { AuthState, AuthUser } from './types'

export interface AuthContextValue {
  state: AuthState
  /** Signs in; throws the API error so the form can display it. */
  login: (credentials: LoginFormValues) => Promise<void>
  logout: () => Promise<void>
  /** Changes the signed-in user's own password; throws the API error so the form can display it. */
  changePassword: (values: ChangePasswordFormValues) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

/** Access the auth state and actions from any component inside <AuthProvider>. */
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)

  if (!value) {
    throw new Error('useAuth() must be used inside <AuthProvider>.')
  }

  return value
}

/**
 * The signed-in user, for components that only render behind <RequireAuth>.
 * Throws if used where nobody is signed in: that would be a routing bug.
 */
export function useCurrentUser(): AuthUser {
  const { state } = useAuth()

  if (state.status !== 'authenticated') {
    throw new Error('useCurrentUser() must be used behind <RequireAuth>.')
  }

  return state.user
}
