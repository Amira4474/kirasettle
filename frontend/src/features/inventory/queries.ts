import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { productKeys } from '../products/queries'
import * as api from './inventory.api'
import type { AdjustmentFormValues, StockInFormValues } from './schemas'
import type { MovementListParams } from './types'

export const inventoryKeys = {
  all: ['tenant', 'inventory'] as const,
  movements: (params: MovementListParams) => [...inventoryKeys.all, 'movements', params] as const,
}

export function useMovementsQuery(params: MovementListParams) {
  return useQuery({
    queryKey: inventoryKeys.movements(params),
    queryFn: () => api.fetchMovements(params),
    placeholderData: keepPreviousData,
  })
}

/**
 * A stock change affects two caches: the ledger AND every product list
 * (stock column, low-stock badges). Invalidate both.
 */
function useInvalidateStock() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
      queryClient.invalidateQueries({ queryKey: productKeys.all }),
    ])
}

export function useStockIn() {
  const invalidate = useInvalidateStock()
  return useMutation({
    mutationFn: ({ productId, values }: { productId: number; values: StockInFormValues }) => api.stockIn(productId, values),
    onSuccess: invalidate,
  })
}

export function useAdjustStock() {
  const invalidate = useInvalidateStock()
  return useMutation({
    mutationFn: ({ productId, values }: { productId: number; values: AdjustmentFormValues }) => api.adjustStock(productId, values),
    onSuccess: invalidate,
  })
}
