/** Shapes returned by the platform console API (backend app/Http/Resources/Platform). */

export type TenantStatus = 'provisioning' | 'active' | 'suspended' | 'failed'

export interface PlatformTenant {
  id: string
  name: string
  status: TenantStatus
  url: string
  database: string
  provisioning_error: string | null
  created_at: string
  updated_at: string
}

/** POST /platform/tenants answers with the tenant plus the first admin's credentials (shown once). */
export interface CreatedTenant {
  data: PlatformTenant
  admin: { email: string; password: string }
}

export interface AdminRef {
  id: number
  name: string
}

export interface AuditLogEntry {
  id: number
  action: string
  tenant_id: string | null
  /** null = performed from artisan ("System"). */
  admin: AdminRef | null
  meta: Record<string, unknown> | null
  created_at: string
}

export interface MigrationStatusRow {
  tenant_id: string
  name: string
  status: TenantStatus
  pending: string[]
}

export interface MigrationRun {
  id: number
  tenant_id: string
  status: 'running' | 'succeeded' | 'failed'
  output: string | null
  admin: AdminRef | null
  started_at: string
  finished_at: string | null
}

export interface PlatformOverview {
  tenants: Record<TenantStatus | 'total', number>
  recent_tenants: PlatformTenant[]
  recent_activity: AuditLogEntry[]
}

export interface TenantFilters {
  search: string
  status: TenantStatus | ''
  page: number
}
