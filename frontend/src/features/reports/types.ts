import type { DayTotals, Totals } from '../dashboard/types'

export type ReportGrouping = 'day' | 'product' | 'category'

export interface ProductRow {
  product_id: number
  name: string
  sku: string
  quantity: number
  revenue: string
}

export interface CategoryRow {
  category_id: number
  name: string
  quantity: number
  revenue: string
}

/**
 * GET /api/v1/reports/sales. The row type depends on group_by, so the
 * response is a discriminated union keyed on meta.group_by.
 */
type ReportMeta<G extends ReportGrouping> = { from: string; to: string; group_by: G; totals: Totals }

export type SalesReport =
  | { data: DayTotals[]; meta: ReportMeta<'day'> }
  | { data: ProductRow[]; meta: ReportMeta<'product'> }
  | { data: CategoryRow[]; meta: ReportMeta<'category'> }

export interface ReportParams {
  from: string
  to: string
  groupBy: ReportGrouping
}
