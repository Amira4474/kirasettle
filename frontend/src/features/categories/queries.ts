import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './categories.api'
import type { CategoryFormValues } from './schemas'

/** Query keys for this shop's categories (see features/platform/queries.ts for the idea). */
export const categoryKeys = {
  all: ['tenant', 'categories'] as const,
  list: (params: api.CategoryListParams) => [...categoryKeys.all, 'list', params] as const,
  options: () => [...categoryKeys.all, 'options'] as const,
}

/**
 * All categories for <select>s. Shares the ['tenant','categories'] prefix, so
 * creating or renaming a category refreshes the dropdowns automatically.
 */
export function useCategoryOptionsQuery() {
  return useQuery({ queryKey: categoryKeys.options(), queryFn: api.fetchCategoryOptions })
}

export function useCategoriesQuery(params: api.CategoryListParams) {
  return useQuery({
    queryKey: categoryKeys.list(params),
    queryFn: () => api.fetchCategories(params),
    placeholderData: keepPreviousData,
  })
}

/**
 * One mutation hook for both create and edit: pass `id` to update.
 * Either way, every cached category list is out of date afterwards.
 */
export function useSaveCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: CategoryFormValues }) =>
      id === undefined ? api.createCategory(values) : api.updateCategory(id, values),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.deleteCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}
