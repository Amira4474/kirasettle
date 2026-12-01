import { useQuery } from '@tanstack/react-query'
import { fetchCurrentTenant } from './tenant.api'

/** Cache key of the current shop. The settings page writes to it after saving. */
export const currentTenantKey = ['tenant', 'current'] as const

export function useCurrentTenantQuery() {
  return useQuery({
    queryKey: currentTenantKey,
    queryFn: ({ signal }) => fetchCurrentTenant(signal),
    retry: false, // "not found" / "suspended" won't change by retrying
    staleTime: Infinity, // only refetched when something says it changed (settings saved)
  })
}
