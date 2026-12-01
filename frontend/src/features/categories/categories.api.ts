import { http } from '../../lib/http'
import type { Paginated, ResourceResponse } from '../../types/api'
import type { CategoryFormValues } from './schemas'
import type { Category } from './types'

export interface CategoryListParams {
  search: string
  page: number
}

export async function fetchCategories({ search, page }: CategoryListParams): Promise<Paginated<Category>> {
  const response = await http.get<Paginated<Category>>('/categories', { params: { page, search: search || undefined } })
  return response.data
}

export async function createCategory(values: CategoryFormValues): Promise<Category> {
  const response = await http.post<ResourceResponse<Category>>('/categories', values)
  return response.data.data
}

export async function updateCategory(id: number, values: CategoryFormValues): Promise<Category> {
  const response = await http.put<ResourceResponse<Category>>(`/categories/${id}`, values)
  return response.data.data
}

export async function deleteCategory(id: number): Promise<void> {
  await http.delete(`/categories/${id}`)
}

/** Every category (up to 100), for dropdowns such as the product form. */
export async function fetchCategoryOptions(): Promise<Category[]> {
  const response = await http.get<Paginated<Category>>('/categories', { params: { per_page: 100 } })
  return response.data.data
}
