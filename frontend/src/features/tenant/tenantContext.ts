import { createContext, useContext } from 'react'
import type { Tenant } from './types'

/**
 * React Context: a way to make a value available to every component below a
 * point in the tree without passing it as a prop through each level
 * ("prop drilling"). TenantGate provides the tenant; any page, layout or
 * component inside it can read it with useTenant().
 *
 * The default `null` means "no provider above me".
 */
export const TenantContext = createContext<Tenant | null>(null)

/**
 * A custom Hook: a function whose name starts with "use" and calls other
 * Hooks. It hides the null check, so callers get a plain `Tenant`, never `null`.
 */
export function useTenant(): Tenant {
  const tenant = useContext(TenantContext)

  if (!tenant) {
    throw new Error('useTenant() must be used inside <TenantGate>.')
  }

  return tenant
}
