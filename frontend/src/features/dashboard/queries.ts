import { useQuery } from '@tanstack/react-query'
import { http } from '../../lib/http'
import type { ResourceResponse } from '../../types/api'
import type { DashboardSummary } from './types'

async function fetchSummary(): Promise<DashboardSummary> {
  const response = await http.get<ResourceResponse<DashboardSummary>>('/dashboard/summary')
  return response.data.data
}

export function useDashboardQuery() {
  return useQuery({
    // Under ['tenant', ...]: a sale, void or stock change elsewhere invalidates it too.
    queryKey: ['tenant', 'sales', 'dashboard'],
    queryFn: fetchSummary,
    refetchInterval: 60_000, // a dashboard left open stays roughly current
  })
}
