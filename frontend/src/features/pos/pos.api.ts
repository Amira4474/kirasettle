import { http } from '../../lib/http'
import type { ResourceResponse } from '../../types/api'
import type { Product } from '../products/types'
import type { CheckoutPayload, Sale } from './types'

/** Exact barcode or SKU (what a scanner types). Throws 404 product_not_found. */
export async function lookupProduct(code: string): Promise<Product> {
  const response = await http.get<ResourceResponse<Product>>('/products/lookup', { params: { code } })
  return response.data.data
}

/**
 * The Idempotency-Key header lets the server recognise a retry of the same
 * checkout (double click, flaky network) and return the original sale.
 */
export async function checkout(payload: CheckoutPayload, idempotencyKey: string): Promise<Sale> {
  const response = await http.post<ResourceResponse<Sale>>('/sales', payload, { headers: { 'Idempotency-Key': idempotencyKey } })
  return response.data.data
}
