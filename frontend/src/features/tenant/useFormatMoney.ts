import { useCallback } from 'react'
import { formatMoney } from '../../lib/money'
import { useTenant } from './tenantContext'

/**
 * Formats amounts in the shop's own currency (from its settings):
 *   const money = useFormatMoney(); money('3.20') → "RM 3.20" / "S$3.20"…
 *
 * A custom hook, because the currency comes from React context, and only
 * components and hooks can read context.
 */
export function useFormatMoney(): (amount: string) => string {
  const { currency } = useTenant()
  return useCallback((amount: string) => formatMoney(amount, currency), [currency])
}
