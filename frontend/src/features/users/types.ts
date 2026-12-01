import type { UserRole } from '../auth/types'

/** A shop staff account (backend UserResource). */
export interface StaffUser {
  id: number
  name: string
  email: string
  role: Exclude<UserRole, 'platform_admin'>
  is_active: boolean
}
