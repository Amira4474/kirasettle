import { fromCents, toCents } from '../../lib/money'
import type { PickedCustomer } from '../customers/CustomerPicker'
import type { Product } from '../products/types'

export type PaymentMethod = 'cash' | 'card'

export interface CartLine {
  productId: number
  name: string
  sku: string
  /** Shelf price when added: for the preview only. The server charges its own current price. */
  unitPrice: string
  quantity: number
  /** Stock when added: the cart won't go above it (the server re-checks). */
  maxQuantity: number
}

export interface CartState {
  lines: CartLine[]
  discount: string
  paymentMethod: PaymentMethod
  amountTendered: string
  /** Optional: who is buying. */
  customer: PickedCustomer | null
}

/**
 * Everything that can happen to the cart, as a discriminated union. A reducer
 * handles each `type`; TypeScript checks the payload of each.
 */
export type CartAction =
  | { type: 'add'; product: Product }
  | { type: 'setQuantity'; productId: number; quantity: number }
  | { type: 'remove'; productId: number }
  | { type: 'setDiscount'; value: string }
  | { type: 'setPaymentMethod'; method: PaymentMethod }
  | { type: 'setTendered'; value: string }
  | { type: 'setCustomer'; customer: PickedCustomer | null }
  | { type: 'clear' }

export const emptyCart: CartState = { lines: [], discount: '', paymentMethod: 'cash', amountTendered: '', customer: null }

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/**
 * A reducer is a pure function: (current state, action) → next state.
 * It never mutates `state`; it returns new objects/arrays instead, which is
 * how React notices the change. Pure functions are also trivial to test.
 */
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const { product } = action
      if (product.stock_quantity < 1) return state

      const existing = state.lines.find((line) => line.productId === product.id)
      if (existing) {
        return {
          ...state,
          lines: state.lines.map((line) =>
            line.productId === product.id ? { ...line, quantity: Math.min(line.quantity + 1, line.maxQuantity) } : line,
          ),
        }
      }

      const line: CartLine = {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        unitPrice: product.price,
        quantity: 1,
        maxQuantity: product.stock_quantity,
      }
      return { ...state, lines: [...state.lines, line] }
    }

    case 'setQuantity':
      if (action.quantity < 1) {
        return { ...state, lines: state.lines.filter((line) => line.productId !== action.productId) }
      }
      return {
        ...state,
        lines: state.lines.map((line) =>
          line.productId === action.productId ? { ...line, quantity: clamp(action.quantity, 1, line.maxQuantity) } : line,
        ),
      }

    case 'remove':
      return { ...state, lines: state.lines.filter((line) => line.productId !== action.productId) }

    case 'setDiscount':
      return { ...state, discount: action.value }

    case 'setPaymentMethod':
      return { ...state, paymentMethod: action.method }

    case 'setTendered':
      return { ...state, amountTendered: action.value }

    case 'setCustomer':
      return { ...state, customer: action.customer }

    case 'clear':
      return emptyCart
  }
}

export interface CartTotals {
  itemCount: number
  subtotal: string
  discount: string
  total: string
  /** null when paying by card, or when the cash entered doesn't cover the total yet. */
  change: string | null
  discountTooHigh: boolean
}

/** Preview totals in integer cents (exact), mirroring the server's rules. */
export function cartTotals(state: CartState): CartTotals {
  const subtotalCents = state.lines.reduce((sum, line) => sum + toCents(line.unitPrice) * line.quantity, 0)
  const discountCents = toCents(state.discount)
  const discountTooHigh = discountCents > subtotalCents
  const totalCents = Math.max(subtotalCents - discountCents, 0)
  const tenderedCents = toCents(state.amountTendered)
  const change = state.paymentMethod === 'cash' && state.amountTendered !== '' && tenderedCents >= totalCents ? fromCents(tenderedCents - totalCents) : null

  return {
    itemCount: state.lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal: fromCents(subtotalCents),
    discount: fromCents(discountCents),
    total: fromCents(totalCents),
    change,
    discountTooHigh,
  }
}
