import { Printer, ShoppingCart } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { formatDateTime } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import type { Sale } from './types'

interface ReceiptDialogProps {
  sale: Sale
  shopName: string
  onNewSale: () => void
}

/** The receipt, built only from the server's response: these are the amounts that were charged. */
export function ReceiptDialog({ sale, shopName, onNewSale }: ReceiptDialogProps) {
  return (
    <Dialog
      open
      onClose={onNewSale}
      title="Sale complete"
      footer={
        <>
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
            Print
          </Button>
          <Button icon={ShoppingCart} onClick={onNewSale} autoFocus>
            New sale
          </Button>
        </>
      }
    >
      {/* .print-area: the only part of the page shown when printing (see index.css). */}
      <div className="print-area rounded-lg border border-dashed border-slate-300 p-4 font-mono text-sm">
        <p className="text-center font-sans text-base font-semibold">{shopName}</p>
        <p className="text-center text-xs text-slate-500">
          {sale.receipt_no} · {formatDateTime(sale.created_at)}
        </p>
        <p className="mb-3 text-center text-xs text-slate-500">Cashier: {sale.cashier.name}</p>

        <table className="w-full text-xs">
          <tbody>
            {sale.items.map((item) => (
              <tr key={item.product_id}>
                <td className="py-0.5">
                  {item.product_name}
                  <br />
                  <span className="text-slate-500">
                    {item.quantity} × {formatMoney(item.unit_price)}
                  </span>
                </td>
                <td className="py-0.5 text-right align-bottom">{formatMoney(item.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-3 space-y-0.5 border-t border-dashed border-slate-300 pt-2 text-xs">
          <ReceiptRow label="Subtotal" amount={sale.subtotal} />
          {sale.discount_total !== '0.00' && <ReceiptRow label="Discount" amount={`-${sale.discount_total}`} raw />}
          <ReceiptRow label="Total" amount={sale.total} strong />
          <ReceiptRow label={sale.payment_method === 'cash' ? 'Cash' : 'Card'} amount={sale.amount_tendered} />
          {sale.payment_method === 'cash' && <ReceiptRow label="Change" amount={sale.change_due} strong />}
        </dl>
        <p className="mt-3 text-center text-xs text-slate-500">Thank you!</p>
      </div>
    </Dialog>
  )
}

function ReceiptRow({ label, amount, strong, raw }: { label: string; amount: string; strong?: boolean; raw?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? 'text-sm font-semibold' : ''}`}>
      <dt>{label}</dt>
      <dd>{raw ? amount : formatMoney(amount)}</dd>
    </div>
  )
}
