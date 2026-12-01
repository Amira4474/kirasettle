/** GET /api/v1/customers (backend CustomerResource). */
export interface Customer {
  id: number
  name: string
  phone: string | null
  email: string | null
  notes: string | null
  /** Present in lists (withCount). */
  sales_count?: number
  created_at: string
}
