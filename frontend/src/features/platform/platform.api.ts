import { http } from '../../lib/http'
import type { Paginated, ResourceResponse } from '../../types/api'
import type { CreateTenantFormValues } from './schemas'
import type {
  AuditLogEntry,
  CreatedTenant,
  MigrationRun,
  MigrationStatusRow,
  PlatformOverview,
  PlatformTenant,
  TenantFilters,
} from './types'

/*
 * Plain async functions, one per endpoint. They know nothing about React or
 * caching; queries.ts wraps them in TanStack Query hooks.
 */

export async function fetchOverview(): Promise<PlatformOverview> {
  const response = await http.get<ResourceResponse<PlatformOverview>>('/platform/overview')
  return response.data.data
}

export async function fetchTenants(filters: TenantFilters): Promise<Paginated<PlatformTenant>> {
  // `params` builds the query string; empty filters are left out.
  const params = { page: filters.page, search: filters.search || undefined, status: filters.status || undefined }
  const response = await http.get<Paginated<PlatformTenant>>('/platform/tenants', { params })
  return response.data
}

export async function fetchTenant(id: string): Promise<PlatformTenant> {
  const response = await http.get<ResourceResponse<PlatformTenant>>(`/platform/tenants/${encodeURIComponent(id)}`)
  return response.data.data
}

export async function createTenant(values: CreateTenantFormValues): Promise<CreatedTenant> {
  const response = await http.post<CreatedTenant>('/platform/tenants', values)
  return response.data
}

export async function suspendTenant(id: string): Promise<PlatformTenant> {
  const response = await http.post<ResourceResponse<PlatformTenant>>(`/platform/tenants/${encodeURIComponent(id)}/suspend`)
  return response.data.data
}

export async function activateTenant(id: string): Promise<PlatformTenant> {
  const response = await http.post<ResourceResponse<PlatformTenant>>(`/platform/tenants/${encodeURIComponent(id)}/activate`)
  return response.data.data
}

export async function deleteTenant(id: string, confirm: string): Promise<void> {
  // DELETE with a body: axios puts it under `data`.
  await http.delete(`/platform/tenants/${encodeURIComponent(id)}`, { data: { confirm } })
}

export async function fetchMigrationStatus(): Promise<MigrationStatusRow[]> {
  const response = await http.get<ResourceResponse<MigrationStatusRow[]>>('/platform/migrations/status')
  return response.data.data
}

export async function runMigrations(tenantIds?: string[]): Promise<MigrationRun[]> {
  const response = await http.post<ResourceResponse<MigrationRun[]>>('/platform/migrations/run', tenantIds ? { tenant_ids: tenantIds } : {})
  return response.data.data
}

export async function fetchMigrationRuns(page: number): Promise<Paginated<MigrationRun>> {
  const response = await http.get<Paginated<MigrationRun>>('/platform/migrations/runs', { params: { page } })
  return response.data
}

export async function fetchAuditLog(page: number, tenantId?: string): Promise<Paginated<AuditLogEntry>> {
  const response = await http.get<Paginated<AuditLogEntry>>('/platform/audit-logs', { params: { page, tenant_id: tenantId } })
  return response.data
}
