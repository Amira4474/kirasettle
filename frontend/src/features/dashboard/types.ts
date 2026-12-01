import type { Sale } from '../sales/types'

/** Revenue and counts for a period: money as exact decimal strings. */
export interface Totals {
  transactions: number
  /** Sum of line totals, before sale discounts. */
  gross_sales: string
  discounts: string
  /** What customers paid: gross_sales − discounts. */
  revenue: string
  items_sold: number
  average_sale: string
}

export interface DayTotals {
  /** Shop-local date, "2026-12-01". */
  date: string
  transactions: number
  items_sold: number
  revenue: string
}

/** GET /api/v1/dashboard/summary */
export interface DashboardSummary {
  /** 'own' for cashiers: every figure is their own sales only. */
  scope: 'shop' | 'own'
  timezone: string
  today: Totals
  last_7_days: DayTotals[]
  low_stock: {
    count: number
    products: Array<{ id: number; name: string; sku: string; stock_quantity: number; reorder_level: number }>
  }
  recent_sales: Sale[]
}
