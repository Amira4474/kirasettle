/** GET /api/v1/tenant → { data: Tenant } (backend TenantResource). Public: no sign-in needed. */
export interface Tenant {
  /** Subdomain slug, e.g. "acme". */
  id: string
  /** Business display name, e.g. "Acme Mart". */
  name: string
  status: 'active' | 'suspended' | 'provisioning' | 'failed'
  /** ISO 4217, e.g. "MYR": used to format every amount in the shop. */
  currency: string
  /** IANA name, e.g. "Asia/Kuala_Lumpur". */
  timezone: string
}
