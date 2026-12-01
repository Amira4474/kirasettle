import { formatDateTime } from '../../lib/format'
import { useSettingsQuery } from '../settings/queries'
import { useTenant } from '../tenant/tenantContext'
import { useFormatMoney } from '../tenant/useFormatMoney'
import type { Sale } from './types'

/**
 * A printable receipt, built only from the server's sale data plus the shop's
 * receipt texts. Shared by the POS (after a sale) and the sales history.
 */
export function Receipt({ sale }: { sale: Sale }) {
  const tenant = useTenant()
  const formatMoney = useFormatMoney()
  const settings = useSettingsQuery().data
  const voided = sale.status === 'voided'

  return (
    // .print-area: the only part of the page shown when printing (see index.css).
    <div className="print-area relative rounded-lg border border-dashed border-slate-300 bg-white p-4 font-mono text-sm">
      {voided && (
        <p className="absolute right-3 top-3 rotate-6 rounded border-2 border-red-600 px-2 text-xs font-bold tracking-widest text-red-600">
          VOIDED
        </p>
      )}
      <p className="text-center font-sans text-base font-semibold">{tenant.name}</p>
      {settings?.receipt_header && <p className="whitespace-pre-line text-center text-xs text-slate-600">{settings.receipt_header}</p>}
      <p className="mt-1 text-center text-xs text-slate-500">
        {sale.receipt_no} · {formatDateTime(sale.created_at)}
      </p>
      <p className="text-center text-xs text-slate-500">Cashier: {sale.cashier.name}</p>
      {sale.customer && <p className="text-center text-xs text-slate-500">Customer: {sale.customer.name}</p>}

      <table className="mt-3 w-full text-xs">
        <tbody>
          {sale.items?.map((item) => (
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
        <Row label="Subtotal" value={formatMoney(sale.subtotal)} />
        {sale.discount_total !== '0.00' && <Row label="Discount" value={`−${formatMoney(sale.discount_total)}`} />}
        <Row label="Total" value={formatMoney(sale.total)} strong />
        <Row label={sale.payment_method === 'cash' ? 'Cash' : 'Card'} value={formatMoney(sale.amount_tendered)} />
        {sale.payment_method === 'cash' && <Row label="Change" value={formatMoney(sale.change_due)} strong />}
      </dl>

      {voided && (
        <p className="mt-3 border-t border-dashed border-red-300 pt-2 text-xs text-red-700">
          Voided {formatDateTime(sale.voided_at)}
          {sale.voided_by && ` by ${sale.voided_by.name}`}: {sale.void_reason}
        </p>
      )}
      <p className="mt-3 whitespace-pre-line text-center text-xs text-slate-500">{settings?.receipt_footer || 'Thank you!'}</p>
    </div>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? 'text-sm font-semibold' : ''}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
