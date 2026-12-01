import { LoginPage } from '../auth/LoginPage'
import { useTenant } from './tenantContext'

/** Staff sign-in, titled with the shop's real name. */
export function TenantLoginPage() {
  const tenant = useTenant()

  return <LoginPage title={`Sign in to ${tenant.name}`} subtitle="Staff sign-in for administrators and cashiers." />
}
