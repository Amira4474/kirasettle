import type { Dispatch, FormEvent } from 'react'
import { Banknote, CreditCard } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { fromCents, MONEY_PATTERN, toCents } from '../../lib/money'
import { cn } from '../../utils/cn'
import { CustomerPicker } from '../customers/CustomerPicker'
import { useFormatMoney } from '../tenant/useFormatMoney'
import type { CartAction, CartState, CartTotals, PaymentMethod } from './cart'

interface PaymentDialogProps {
  cart: CartState
  totals: CartTotals
  dispatch: Dispatch<CartAction>
  onClose: () => void
  onCharge: () => void
  isCharging: boolean
  errors: string[]
}

const methods: Array<{ value: PaymentMethod; label: string; icon: typeof Banknote }> = [
  { value: 'cash', label: 'Cash', icon: Banknote },
  { value: 'card', label: 'Card', icon: CreditCard },
]

/**
 * "Exact" plus the next round notes above the total, e.g. total 7.50 →
 * 7.50, 10, 20, 50, 100. Integer cents, so no float surprises.
 */
function quickCashAmounts(total: string): string[] {
  const totalCents = toCents(total)
  const notes = [1000, 2000, 5000, 10000].filter((cents) => cents > totalCents)
  return [total, ...notes.map(fromCents)].slice(0, 4)
}

/**
 * The second step of a sale: how the customer pays. It reads and changes the
 * same cart state as the POS page (passed in as `cart` + `dispatch`), so
 * closing and reopening the dialog keeps what was entered.
 */
export function PaymentDialog({ cart, totals, dispatch, onClose, onCharge, isCharging, errors }: PaymentDialogProps) {
  const formatMoney = useFormatMoney()
  const discountValid = cart.discount === '' || MONEY_PATTERN.test(cart.discount)
  const cashValid = cart.paymentMethod === 'card' || (MONEY_PATTERN.test(cart.amountTendered) && totals.change !== null)
  const canCharge = discountValid && !totals.discountTooHigh && cashValid

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // Enter in any field charges, like pressing the button
    if (canCharge && !isCharging) onCharge()
  }

  return (
    <Dialog open onClose={onClose} title="Payment" description={`${totals.itemCount} item(s)`}>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="rounded-lg bg-slate-50 px-4 py-3 text-center">
          <p className="text-sm text-slate-500">Total to pay</p>
          <p className="text-3xl font-semibold tabular-nums text-slate-900" data-testid="payment-total">
            {formatMoney(totals.total)}
          </p>
          {totals.discount !== '0.00' && (
            <p className="text-xs text-slate-500">
              {formatMoney(totals.subtotal)} − {formatMoney(totals.discount)} discount
            </p>
          )}
        </div>

        <CustomerPicker value={cart.customer} onChange={(customer) => dispatch({ type: 'setCustomer', customer })} />

        <Input
          label="Discount"
          inputMode="decimal"
          placeholder="0.00"
          value={cart.discount}
          onChange={(e) => dispatch({ type: 'setDiscount', value: e.target.value })}
          error={!discountValid ? 'Enter an amount like 1.50.' : totals.discountTooHigh ? 'More than the subtotal.' : undefined}
        />

        <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-2 gap-2">
          {methods.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={cart.paymentMethod === value}
              onClick={() => dispatch({ type: 'setPaymentMethod', method: value })}
              className={cn(
                'flex h-12 items-center justify-center gap-2 rounded-lg border text-sm font-medium',
                cart.paymentMethod === value ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-600 hover:bg-slate-50',
              )}
            >
              <Icon className="size-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>

        {cart.paymentMethod === 'cash' && (
          <div className="space-y-3">
            <Input
              label="Cash received"
              inputMode="decimal"
              placeholder="0.00"
              autoFocus
              value={cart.amountTendered}
              onChange={(e) => dispatch({ type: 'setTendered', value: e.target.value })}
            />
            <div className="flex flex-wrap gap-2" aria-label="Quick cash amounts">
              {quickCashAmounts(totals.total).map((amount, index) => (
                <Button key={amount} variant="secondary" size="sm" onClick={() => dispatch({ type: 'setTendered', value: amount })}>
                  {index === 0 ? 'Exact' : formatMoney(amount)}
                </Button>
              ))}
            </div>
            <p className="text-sm text-slate-600" aria-live="polite">
              {totals.change !== null ? (
                <>
                  Change: <span className="text-lg font-semibold tabular-nums text-slate-900">{formatMoney(totals.change)}</span>
                </>
              ) : (
                cart.amountTendered !== '' && 'Not enough cash for the total.'
              )}
            </p>
          </div>
        )}

        {errors.length > 0 && (
          <ul role="alert" className="space-y-1 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}

        <div className="flex justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={isCharging}>
            Back to cart
          </Button>
          <Button type="submit" className="min-w-40" disabled={!canCharge} isLoading={isCharging}>
            Charge {formatMoney(totals.total)}
          </Button>
        </div>
        <p className="text-center text-xs text-slate-400">The final amounts are calculated by the server.</p>
      </form>
    </Dialog>
  )
}
