/** POST /api/v1/sales and GET /api/v1/sales/{id} (backend SaleResource). All money is server-calculated. */
export interface Sale {
  id: number
  receipt_no: string
  status: 'completed' | 'voided'
  payment_method: 'cash' | 'card'
  subtotal: string
  discount_total: string
  total: string
  amount_tendered: string
  change_due: string
  items: Array<{
    product_id: number
    product_name: string
    sku: string
    unit_price: string
    quantity: number
    line_total: string
  }>
  cashier: { id: number; name: string }
  created_at: string
}

/** Request body: what and how many. Never prices. */
export interface CheckoutPayload {
  items: Array<{ product_id: number; quantity: number }>
  payment_method: 'cash' | 'card'
  amount_tendered: string | null
  discount: string | null
}
