export type { Sale } from '../sales/types'

/** Request body: what and how many. Never prices. */
export interface CheckoutPayload {
  items: Array<{ product_id: number; quantity: number }>
  payment_method: 'cash' | 'card'
  amount_tendered: string | null
  discount: string | null
  customer_id: number | null
}
