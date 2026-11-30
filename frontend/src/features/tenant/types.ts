/** GET /api/v1/tenant → { data: Tenant } (backend TenantResource). */
export interface Tenant {
  /** Subdomain slug, e.g. "acme". */
  id: string
  /** Business display name, e.g. "Acme Mart". */
  name: string
  status: 'active' | 'suspended' | 'provisioning' | 'failed'
}

/** Laravel API Resources wrap single objects in a `data` key. */
export interface ResourceResponse<T> {
  data: T
}
