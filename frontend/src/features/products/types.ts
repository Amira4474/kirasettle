/** GET /api/v1/products (backend ProductResource). */
export interface Product {
  id: number
  sku: string
  barcode: string | null
  name: string
  description: string | null
  /** Decimal string, e.g. "12.50". Never do arithmetic with it in the browser. */
  price: string
  /**
   * Admins only. The API leaves the key out for cashiers, so it may be absent
   * (`?`) as well as null (no cost recorded).
   */
  cost?: string | null
  stock_quantity: number
  reorder_level: number
  is_low_stock: boolean
  is_active: boolean
  category: { id: number; name: string }
  created_at: string
  updated_at: string
}

export interface ProductListParams {
  search: string
  categoryId: string
  status: '' | 'active' | 'inactive'
  lowStock: boolean
  page: number
  /** Default 15; the POS grid asks for more. */
  perPage?: number
}
