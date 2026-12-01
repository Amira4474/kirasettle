/** A sale / receipt (backend SaleResource). Every amount is calculated by the server. */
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
  /** Present on single receipts; left out of list responses. */
  items?: Array<{
    product_id: number
    product_name: string
    sku: string
    unit_price: string
    quantity: number
    line_total: string
  }>
  cashier: { id: number; name: string }
  customer: { id: number; name: string } | null
  voided_at: string | null
  voided_by?: { id: number; name: string } | null
  void_reason: string | null
  created_at: string
}

export interface SaleListParams {
  search: string
  status: '' | 'completed' | 'voided'
  from: string
  to: string
  page: number
}
