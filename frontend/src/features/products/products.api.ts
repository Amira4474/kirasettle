import { http } from '../../lib/http'
import type { Paginated, ResourceResponse } from '../../types/api'
import type { ProductFormValues } from './schemas'
import type { Product, ProductListParams } from './types'

export async function fetchProducts(params: ProductListParams): Promise<Paginated<Product>> {
  const response = await http.get<Paginated<Product>>('/products', {
    params: {
      page: params.page,
      search: params.search || undefined,
      category_id: params.categoryId || undefined,
      status: params.status || undefined,
      low_stock: params.lowStock ? 1 : undefined,
      per_page: params.perPage,
    },
  })
  return response.data
}

/**
 * Form values → API body. Money stays a string (the API requires that);
 * empty optional fields become null; ids and counts become numbers.
 */
function toPayload(values: ProductFormValues) {
  return {
    name: values.name,
    sku: values.sku,
    barcode: values.barcode || null,
    category_id: Number(values.category_id),
    price: values.price,
    cost: values.cost || null,
    reorder_level: Number(values.reorder_level),
    description: values.description || null,
    is_active: values.is_active,
  }
}

export async function createProduct(values: ProductFormValues): Promise<Product> {
  const response = await http.post<ResourceResponse<Product>>('/products', toPayload(values))
  return response.data.data
}

export async function updateProduct(id: number, values: ProductFormValues): Promise<Product> {
  const response = await http.put<ResourceResponse<Product>>(`/products/${id}`, toPayload(values))
  return response.data.data
}

export async function archiveProduct(id: number): Promise<void> {
  await http.delete(`/products/${id}`)
}
