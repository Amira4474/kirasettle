import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './products.api'
import type { ProductFormValues } from './schemas'
import type { ProductListParams } from './types'

export const productKeys = {
  all: ['tenant', 'products'] as const,
  list: (params: ProductListParams) => [...productKeys.all, 'list', params] as const,
}

export function useProductsQuery(params: ProductListParams) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => api.fetchProducts(params),
    placeholderData: keepPreviousData,
  })
}

export function useSaveProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: ProductFormValues }) =>
      id === undefined ? api.createProduct(values) : api.updateProduct(id, values),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: productKeys.all }),
  })
}

export function useArchiveProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.archiveProduct,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: productKeys.all }),
  })
}
