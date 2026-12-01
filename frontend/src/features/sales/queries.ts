import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { inventoryKeys } from '../inventory/queries'
import { productKeys } from '../products/queries'
import * as api from './sales.api'
import type { SaleListParams } from './types'

export const saleKeys = {
  all: ['tenant', 'sales'] as const,
  list: (params: SaleListParams & { customerId?: string }) => [...saleKeys.all, 'list', params] as const,
  detail: (id: string) => [...saleKeys.all, 'detail', id] as const,
}

export function useSalesQuery(params: SaleListParams & { customerId?: string }) {
  return useQuery({ queryKey: saleKeys.list(params), queryFn: () => api.fetchSales(params), placeholderData: keepPreviousData })
}

export function useSaleQuery(id: string) {
  return useQuery({ queryKey: saleKeys.detail(id), queryFn: () => api.fetchSale(id) })
}

/** Voiding changes the sale, the stock levels and the ledger. */
export function useVoidSale() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => api.voidSale(id, reason),
    onSuccess: (sale) => {
      queryClient.setQueryData(saleKeys.detail(String(sale.id)), sale)
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: saleKeys.all }),
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
        queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
      ])
    },
  })
}
