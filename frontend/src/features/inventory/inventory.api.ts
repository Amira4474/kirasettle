import { http } from '../../lib/http'
import type { Paginated, ResourceResponse } from '../../types/api'
import type { Product } from '../products/types'
import type { AdjustmentFormValues, StockInFormValues } from './schemas'
import type { MovementListParams, StockMovement } from './types'

/** POST stock-in / adjustments answer with the new movement and the updated product. */
type MovementCreated = ResourceResponse<StockMovement> & { product: ResourceResponse<Product>['data'] }

export async function fetchMovements(params: MovementListParams): Promise<Paginated<StockMovement>> {
  const response = await http.get<Paginated<StockMovement>>('/stock-movements', {
    params: { page: params.page, product_id: params.productId || undefined, type: params.type || undefined },
  })
  return response.data
}

export async function stockIn(productId: number, values: StockInFormValues): Promise<MovementCreated> {
  const response = await http.post<MovementCreated>(`/products/${productId}/stock-in`, {
    quantity: Number(values.quantity),
    note: values.note || null,
  })
  return response.data
}

export async function adjustStock(productId: number, values: AdjustmentFormValues): Promise<MovementCreated> {
  const amount = Number(values.quantity)
  const response = await http.post<MovementCreated>(`/products/${productId}/adjustments`, {
    quantity: values.direction === 'remove' ? -amount : amount,
    reason: values.reason,
  })
  return response.data
}
