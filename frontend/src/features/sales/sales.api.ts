import { http } from '../../lib/http'
import type { Paginated, ResourceResponse } from '../../types/api'
import type { Sale, SaleListParams } from './types'

export async function fetchSales(params: SaleListParams & { customerId?: string }): Promise<Paginated<Sale>> {
  const response = await http.get<Paginated<Sale>>('/sales', {
    params: {
      page: params.page,
      search: params.search || undefined,
      status: params.status || undefined,
      from: params.from || undefined,
      to: params.to || undefined,
      customer_id: params.customerId || undefined,
    },
  })
  return response.data
}

export async function fetchSale(id: string): Promise<Sale> {
  const response = await http.get<ResourceResponse<Sale>>(`/sales/${encodeURIComponent(id)}`)
  return response.data.data
}

export async function voidSale(id: number, reason: string): Promise<Sale> {
  const response = await http.post<ResourceResponse<Sale>>(`/sales/${id}/void`, { reason })
  return response.data.data
}
