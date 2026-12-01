import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { http } from '../../lib/http'
import type { ReportParams, SalesReport } from './types'

const toQuery = ({ from, to, groupBy }: ReportParams) => ({ from, to, group_by: groupBy })

export function useSalesReportQuery(params: ReportParams) {
  return useQuery({
    queryKey: ['tenant', 'sales', 'report', params],
    queryFn: async () => (await http.get<SalesReport>('/reports/sales', { params: toQuery(params) })).data,
    placeholderData: keepPreviousData, // keep the previous chart while the next range loads
  })
}

/**
 * The CSV link. A plain <a href>: the browser downloads it with the session
 * cookie (same origin), so no JavaScript download code is needed.
 */
export function exportUrl(params: ReportParams): string {
  return `/api/v1/reports/sales/export?${new URLSearchParams(toQuery(params)).toString()}`
}
