import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './platform.api'
import type { CreateTenantFormValues, PlatformAdminFormValues } from './schemas'
import type { TenantFilters } from './types'

/**
 * Query keys: the cache's "addresses". Structured from general to specific, so
 * invalidating ['platform', 'tenants'] refreshes every tenant list AND every
 * tenant detail at once. A factory object keeps them consistent (no typos).
 */
export const platformKeys = {
  all: ['platform'] as const,
  overview: () => [...platformKeys.all, 'overview'] as const,
  tenants: () => [...platformKeys.all, 'tenants'] as const,
  tenantList: (filters: TenantFilters) => [...platformKeys.tenants(), 'list', filters] as const,
  tenant: (id: string) => [...platformKeys.tenants(), 'detail', id] as const,
  migrationStatus: () => [...platformKeys.all, 'migrations', 'status'] as const,
  migrationRuns: (page: number) => [...platformKeys.all, 'migrations', 'runs', page] as const,
  auditLog: (page: number, tenantId?: string) => [...platformKeys.all, 'audit', page, tenantId] as const,
  admins: () => [...platformKeys.all, 'admins'] as const,
  adminList: (search: string, page: number) => [...platformKeys.admins(), { search, page }] as const,
}

/* ---------- Reading data: useQuery ---------- */

export function useOverviewQuery() {
  return useQuery({ queryKey: platformKeys.overview(), queryFn: api.fetchOverview })
}

export function useTenantsQuery(filters: TenantFilters) {
  return useQuery({
    // The filters are part of the key: each search/page combination is cached separately.
    queryKey: platformKeys.tenantList(filters),
    queryFn: () => api.fetchTenants(filters),
    // Keep showing the previous page while the next one loads (no flash of "Loading…").
    placeholderData: keepPreviousData,
  })
}

export function useTenantQuery(id: string) {
  return useQuery({ queryKey: platformKeys.tenant(id), queryFn: () => api.fetchTenant(id) })
}

export function useMigrationStatusQuery() {
  return useQuery({ queryKey: platformKeys.migrationStatus(), queryFn: api.fetchMigrationStatus })
}

export function useMigrationRunsQuery(page: number) {
  return useQuery({
    queryKey: platformKeys.migrationRuns(page),
    queryFn: () => api.fetchMigrationRuns(page),
    placeholderData: keepPreviousData,
  })
}

export function useAuditLogQuery(page: number, tenantId?: string) {
  return useQuery({
    queryKey: platformKeys.auditLog(page, tenantId),
    queryFn: () => api.fetchAuditLog(page, tenantId),
    placeholderData: keepPreviousData,
  })
}

export function useAdminsQuery(search: string, page: number) {
  return useQuery({
    queryKey: platformKeys.adminList(search, page),
    queryFn: () => api.fetchAdmins(search, page),
    placeholderData: keepPreviousData,
  })
}

/* ---------- Changing data: useMutation ---------- */

/**
 * After any tenant change, several screens are out of date: lists, the detail
 * page, the overview counts and the audit log. Invalidating marks them stale;
 * whichever is on screen refetches immediately, the rest on their next visit.
 */
function useInvalidateTenantData() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: platformKeys.all })
}

export function useCreateTenant() {
  const invalidate = useInvalidateTenantData()
  return useMutation({
    mutationFn: (values: CreateTenantFormValues) => api.createTenant(values),
    onSettled: invalidate, // also after a failure: a failed shop is still created
  })
}

export function useSuspendTenant() {
  const invalidate = useInvalidateTenantData()
  return useMutation({ mutationFn: api.suspendTenant, onSuccess: invalidate })
}

export function useActivateTenant() {
  const invalidate = useInvalidateTenantData()
  return useMutation({ mutationFn: api.activateTenant, onSuccess: invalidate })
}

export function useDeleteTenant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, confirm }: { id: string; confirm: string }) => api.deleteTenant(id, confirm),
    onSuccess: (_result, { id }) => {
      // The deleted tenant's detail would now 404: drop it instead of refetching.
      queryClient.removeQueries({ queryKey: platformKeys.tenant(id) })
      return queryClient.invalidateQueries({ queryKey: platformKeys.all })
    },
  })
}

export function useRunMigrations() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (tenantIds?: string[]) => api.runMigrations(tenantIds),
    onSettled: () => queryClient.invalidateQueries({ queryKey: platformKeys.all }),
  })
}

/*
 * Admin changes refresh everything under ['platform']: the admin list, and the
 * audit log and overview activity, which record each change.
 */
export function useCreateAdmin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: Pick<PlatformAdminFormValues, 'name' | 'email'>) => api.createAdmin(values),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: platformKeys.all }),
  })
}

export function useUpdateAdmin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: PlatformAdminFormValues }) => api.updateAdmin(id, values),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: platformKeys.all }),
  })
}

export function useResetAdminPassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.resetAdminPassword,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: platformKeys.all }),
  })
}
