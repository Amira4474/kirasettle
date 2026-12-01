import type { BadgeTone } from '../../components/ui/Badge'
import type { StockMovementType } from './types'

export const movementTypeLabel: Record<StockMovementType, string> = {
  stock_in: 'Stock in',
  adjustment: 'Adjustment',
  sale: 'Sale',
  void: 'Sale voided',
}

export const movementTypeTone: Record<StockMovementType, BadgeTone> = {
  stock_in: 'success',
  adjustment: 'warning',
  sale: 'brand',
  void: 'neutral',
}

export function isMovementType(value: string): value is StockMovementType {
  return value in movementTypeLabel
}

/** +24 / −3, with a real minus sign for readability. */
export function formatChange(quantity: number): string {
  return quantity > 0 ? `+${quantity}` : `−${Math.abs(quantity)}`
}
