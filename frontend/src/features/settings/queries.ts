import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { currentTenantKey } from '../tenant/queries'
import type { Tenant } from '../tenant/types'
import * as api from './settings.api'

export const settingsKey = ['tenant', 'settings'] as const

export function useSettingsQuery() {
  return useQuery({ queryKey: settingsKey, queryFn: api.fetchSettings, staleTime: 5 * 60_000 })
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.updateSettings,
    onSuccess: (settings) => {
      // We already have the new values: write them straight into the cache
      // instead of refetching. setQueryData's updater gets the old value.
      queryClient.setQueryData(settingsKey, settings)
      queryClient.setQueryData<Tenant>(currentTenantKey, (tenant) =>
        tenant ? { ...tenant, name: settings.name, currency: settings.currency, timezone: settings.timezone } : tenant,
      )
      // Every amount on screen is formatted with the currency: refresh lists too.
      return queryClient.invalidateQueries({ queryKey: ['tenant'], predicate: (query) => query.queryKey[1] !== 'current' })
    },
  })
}
