import { http } from '../../lib/http'
import type { ResourceResponse } from '../../types/api'
import type { Tenant } from './types'

/**
 * The shop this subdomain belongs to. The backend works out the tenant from
 * the request host, so no id is sent: acme.localhost always gets "acme".
 *
 * Throws (axios) for 404 tenant_not_found, 403 tenant_suspended,
 * 503 tenant_unavailable and network errors. TenantGate turns those into screens.
 */
export async function fetchCurrentTenant(signal?: AbortSignal): Promise<Tenant> {
  const response = await http.get<ResourceResponse<Tenant>>('/tenant', { signal })
  return response.data.data
}
