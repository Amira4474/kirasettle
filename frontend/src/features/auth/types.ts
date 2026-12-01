/** Which login this is: shop staff on {tenant}.localhost, or KiraSettle staff on admin.localhost. */
export type AuthArea = 'tenant' | 'platform'

/** Tenant staff roles (backend App\Enums\UserRole) plus the platform admin. */
export type UserRole = 'admin' | 'cashier' | 'platform_admin'

/** The signed-in person (backend UserResource / PlatformAdminResource). */
export interface AuthUser {
  id: number
  name: string
  email: string
  role: UserRole
}

/**
 * What the app knows about the current visitor. Same discriminated-union idea
 * as TenantGate: "loading" exists because on page load we must ask the server
 * whether the session cookie still belongs to a signed-in user.
 */
export type AuthState =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'authenticated'; user: AuthUser }
