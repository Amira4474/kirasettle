import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './customers.api'
import type { CustomerFormValues } from './schemas'

export const customerKeys = {
  all: ['tenant', 'customers'] as const,
  list: (params: api.CustomerListParams) => [...customerKeys.all, 'list', params] as const,
}

export function useCustomersQuery(params: api.CustomerListParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: customerKeys.list(params),
    queryFn: () => api.fetchCustomers(params),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  })
}

export function useSaveCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: CustomerFormValues }) =>
      id === undefined ? api.createCustomer(values) : api.updateCustomer(id, values),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: customerKeys.all }),
  })
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.deleteCustomer,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: customerKeys.all }),
  })
}
