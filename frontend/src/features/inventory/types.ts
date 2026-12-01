export type StockMovementType = 'stock_in' | 'adjustment' | 'sale' | 'void'

/** GET /api/v1/stock-movements (backend StockMovementResource). */
export interface StockMovement {
  id: number
  type: StockMovementType
  /** Signed: +24 received, -3 damaged. */
  quantity: number
  balance_after: number
  reason: string | null
  product: { id: number; name: string; sku: string }
  user: { id: number; name: string }
  created_at: string
}

export interface MovementListParams {
  productId: string
  type: StockMovementType | ''
  page: number
}
