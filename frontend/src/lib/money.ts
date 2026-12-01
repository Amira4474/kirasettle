/**
 * Money in the browser.
 *
 * The API sends amounts as decimal STRINGS ("12.50"). The UI only ever
 * formats them for display and sends what the user typed back as a string.
 * It never does arithmetic with JavaScript numbers, which are binary floats:
 * 0.1 + 0.2 === 0.30000000000000004. Totals are calculated by Laravel.
 */

/** Shop currency. Milestone 10 replaces this with the shop's own setting. */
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
