import { describe, expect, it } from 'vitest'
import { fromCents, toCents } from '../../lib/money'
import type { Product } from '../products/types'
import { cartReducer, cartTotals, emptyCart, type CartState } from './cart'

function product(overrides: Partial<Product>): Product {
  return {
    id: 1, sku: 'SKU', barcode: null, name: 'Item', description: null, price: '1.00', stock_quantity: 10, reorder_level: 0,
    is_low_stock: false, is_active: true, category: { id: 1, name: 'Cat' }, created_at: '', updated_at: '', ...overrides,
  }
}

const cola = product({ id: 1, name: 'Cola', price: '3.20', stock_quantity: 3 })
const water = product({ id: 2, name: 'Water', price: '1.50' })

/** Apply several actions in a row, like a cashier would. */
const run = (...actions: Parameters<typeof cartReducer>[1][]): CartState => actions.reduce(cartReducer, emptyCart)

describe('money in cents', () => {
  it('converts exactly, without floats', () => {
    expect(toCents('3.20')).toBe(320)
    expect(toCents('12.5')).toBe(1250)
    expect(toCents('7')).toBe(700)
    expect(fromCents(30)).toBe('0.30')
    // The classic float trap: 0.1 + 0.2 !== 0.3. In cents it's 10 + 20 === 30.
    expect(fromCents(toCents('0.1') + toCents('0.2'))).toBe('0.30')
  })
})

describe('cartReducer', () => {
  it('adds a product, and increments when added again', () => {
    const cart = run({ type: 'add', product: cola }, { type: 'add', product: cola }, { type: 'add', product: water })
    expect(cart.lines.map((l) => [l.name, l.quantity])).toEqual([['Cola', 2], ['Water', 1]])
  })

  it('never goes above the stock known when the product was added', () => {
    const cart = run(...Array.from({ length: 5 }, () => ({ type: 'add' as const, product: cola })))
    expect(cart.lines[0].quantity).toBe(3)
    expect(run({ type: 'add', product: cola }, { type: 'setQuantity', productId: 1, quantity: 99 }).lines[0].quantity).toBe(3)
  })

  it('ignores products that are out of stock', () => {
    expect(run({ type: 'add', product: product({ stock_quantity: 0 }) }).lines).toHaveLength(0)
  })

  it('removes a line when its quantity drops below one', () => {
    expect(run({ type: 'add', product: cola }, { type: 'setQuantity', productId: 1, quantity: 0 }).lines).toHaveLength(0)
  })

  it('does not mutate the previous state', () => {
    const before = run({ type: 'add', product: cola })
    const after = cartReducer(before, { type: 'add', product: cola })
    expect(before.lines[0].quantity).toBe(1) // React relies on this to detect changes
    expect(after.lines[0].quantity).toBe(2)
  })
})

describe('cartTotals', () => {
  it('matches the server rules: subtotal, discount, total and change', () => {
    const cart = run(
      { type: 'add', product: cola }, { type: 'add', product: cola }, { type: 'add', product: cola }, // 3 × 3.20
      { type: 'add', product: water }, { type: 'add', product: water }, // 2 × 1.50
      { type: 'setDiscount', value: '0.60' },
      { type: 'setTendered', value: '20' },
    )
    expect(cartTotals(cart)).toEqual({ itemCount: 5, subtotal: '12.60', discount: '0.60', total: '12.00', change: '8.00', discountTooHigh: false })
  })

  it('has no change for card payments or insufficient cash, and flags a too-high discount', () => {
    const cart = run({ type: 'add', product: cola }, { type: 'setTendered', value: '1.00' })
    expect(cartTotals(cart).change).toBeNull()
    expect(cartTotals({ ...cart, paymentMethod: 'card', amountTendered: '50' }).change).toBeNull()
    expect(cartTotals({ ...cart, discount: '5.00' }).discountTooHigh).toBe(true)
  })
})
