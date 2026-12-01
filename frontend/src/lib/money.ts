/**
 * Money in the browser.
 *
 * The API sends amounts as decimal STRINGS ("12.50"). The UI only ever
 * formats them for display and sends what the user typed back as a string.
 * It never does arithmetic with JavaScript numbers, which are binary floats:
 * 0.1 + 0.2 === 0.30000000000000004. Totals are calculated by Laravel.
 */

/** Fallback currency. Shop pages use the shop's own (see useFormatMoney). */
export const DEFAULT_CURRENCY = 'MYR'

/** An amount with at most two decimals: "12", "12.5", "12.50" (same rule as the API). */
export const MONEY_PATTERN = /^\d{1,10}(\.\d{1,2})?$/

/**
 * "12.50" → "RM 12.50". Converting to Number here is safe: it's only for
 * display, and every value up to the API's maximum has fewer significant
 * digits than a double holds exactly at two decimals.
 */
export function formatMoney(amount: string, currency: string = DEFAULT_CURRENCY): string {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(amount))
}

/**
 * "12.5" → 1250. Parses the decimal STRING digit by digit (no float is ever
 * involved), so the result is exact. Integers are exact in JavaScript up to
 * 9,007,199,254,740,991 cents, far beyond any till.
 *
 * Only for client-side PREVIEWS (the cart total before paying). The amounts
 * on a receipt always come from the server.
 */
export function toCents(amount: string): number {
  if (!MONEY_PATTERN.test(amount)) return 0
  const [whole, fraction = ''] = amount.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

/** 1250 → "12.50" (non-negative amounts). */
export function fromCents(cents: number): string {
  const whole = Math.floor(cents / 100)
  const fraction = String(cents % 100).padStart(2, '0')
  return `${whole}.${fraction}`
}
