import { useReducer, useRef, useState, type FormEvent, type RefObject } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Minus, Plus, ScanBarcode, Trash2, Wallet } from 'lucide-react'
import { QueryState } from '../../components/shared/QueryState'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { toApiError } from '../../lib/http'
import { inventoryKeys } from '../inventory/queries'
import { productKeys, useProductsQuery } from '../products/queries'
import type { Product } from '../products/types'
import { useFormatMoney } from '../tenant/useFormatMoney'
import { cartReducer, cartTotals, emptyCart } from './cart'
import { PaymentDialog } from './PaymentDialog'
import { checkout, lookupProduct } from './pos.api'
import { ReceiptDialog } from './ReceiptDialog'
import type { CheckoutPayload, Sale } from './types'

/**
 * The till. Cart state lives in a reducer (useReducer): many related values
 * (lines, discount, payment) changed by many kinds of events, all in one pure,
 * testable function (cart.ts) instead of a dozen setState calls.
 */
export function PosPage() {
  const formatMoney = useFormatMoney()
  const queryClient = useQueryClient()
  const [cart, dispatch] = useReducer(cartReducer, emptyCart)
  const totals = cartTotals(cart)
  const [completedSale, setCompletedSale] = useState<Sale | null>(null)
  const [isPaying, setIsPaying] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const barcodeInput = useRef<HTMLInputElement>(null)

  /*
   * Idempotency key: a useRef, because changing it must not re-render.
   * The same key is reused ONLY for an identical retry (same payload), e.g.
   * after a network error. Any change to the cart gets a fresh key, so a
   * retry can never be confused with a different sale.
   */
  const pendingCheckout = useRef<{ fingerprint: string; key: string } | null>(null)

  const checkoutMutation = useMutation({
    mutationFn: ({ payload, key }: { payload: CheckoutPayload; key: string }) => checkout(payload, key),
    onSuccess: (sale) => {
      pendingCheckout.current = null
      setIsPaying(false) // swap the payment dialog for the receipt
      setCompletedSale(sale)
      // Stock changed: product lists and the stock ledger are now out of date.
      void queryClient.invalidateQueries({ queryKey: productKeys.all })
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
    },
    onError: (error) => {
      const apiError = toApiError(error)
      setErrors(apiError.fieldErrors ? Object.values(apiError.fieldErrors).flat() : [apiError.message])
    },
  })

  function charge() {
    setErrors([])
    const payload: CheckoutPayload = {
      items: cart.lines.map((line) => ({ product_id: line.productId, quantity: line.quantity })),
      payment_method: cart.paymentMethod,
      amount_tendered: cart.paymentMethod === 'cash' ? cart.amountTendered : null,
      discount: cart.discount || null,
      customer_id: cart.customer?.id ?? null,
    }
    const fingerprint = JSON.stringify(payload)
    if (pendingCheckout.current?.fingerprint !== fingerprint) {
      pendingCheckout.current = { fingerprint, key: crypto.randomUUID() }
    }
    checkoutMutation.mutate({ payload, key: pendingCheckout.current.key })
  }

  function startNewSale() {
    setCompletedSale(null)
    setErrors([])
    dispatch({ type: 'clear' })
    // Focus the scanner field again: the next customer is already waiting.
    barcodeInput.current?.focus()
  }

  return (
    // pb-24 on small screens: room for the fixed checkout bar at the bottom.
    <div className="grid gap-6 pb-24 lg:grid-cols-[1fr_24rem] lg:pb-0">
      <section aria-label="Find products" className="space-y-4">
        <BarcodeForm inputRef={barcodeInput} onFound={(product) => dispatch({ type: 'add', product })} />
        <ProductPicker onPick={(product) => dispatch({ type: 'add', product })} />
      </section>

      <section id="cart" aria-label="Cart" className="flex scroll-mt-20 flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)]">
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Cart</h2>
          <span className="text-sm text-slate-500">{totals.itemCount} item(s)</span>
        </header>

        <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
          {cart.lines.length === 0 && <li className="py-10 text-center text-sm text-slate-500">Scan or pick a product to start a sale.</li>}
          {cart.lines.map((line) => (
            <li key={line.productId} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{line.name}</p>
                <p className="text-xs text-slate-500">{formatMoney(line.unitPrice)} each</p>
              </div>
              <div className="flex items-center gap-1">
                <IconButton label={`One less ${line.name}`} icon={Minus} onClick={() => dispatch({ type: 'setQuantity', productId: line.productId, quantity: line.quantity - 1 })} />
                <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-label={`Quantity of ${line.name}`}>
                  {line.quantity}
                </span>
                <IconButton
                  label={`One more ${line.name}`}
                  icon={Plus}
                  disabled={line.quantity >= line.maxQuantity}
                  onClick={() => dispatch({ type: 'setQuantity', productId: line.productId, quantity: line.quantity + 1 })}
                />
              </div>
              <IconButton label={`Remove ${line.name}`} icon={Trash2} onClick={() => dispatch({ type: 'remove', productId: line.productId })} />
            </li>
          ))}
        </ul>

        {/* Compact footer: the cart lines above get the space. Payment details live in a dialog. */}
        <div className="space-y-3 border-t border-slate-100 px-5 py-4">
          <dl className="space-y-1 text-sm">
            {totals.discount !== '0.00' && (
              <>
                <div className="flex justify-between text-slate-600">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums">{formatMoney(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between text-slate-600">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">−{formatMoney(totals.discount)}</dd>
                </div>
              </>
            )}
            <div className="flex justify-between text-lg font-semibold text-slate-900">
              <dt>Total</dt>
              <dd className="tabular-nums" data-testid="cart-total">
                {formatMoney(totals.total)}
              </dd>
            </div>
          </dl>
          <Button className="h-12 w-full text-base" icon={Wallet} disabled={cart.lines.length === 0} onClick={() => setIsPaying(true)}>
            Pay {formatMoney(totals.total)}
          </Button>
        </div>
      </section>

      {/*
        Small screens: the cart sits below the product grid, out of sight. This
        bar keeps the count and total visible and checkout one tap away.
      */}
      {cart.lines.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-3 border-t border-slate-200 bg-white px-4 py-3 shadow-lg lg:hidden">
          <a href="#cart" className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-slate-900">
              {totals.itemCount} item(s) · {formatMoney(totals.total)}
            </span>
            <span className="text-xs font-medium text-brand-700">View cart</span>
          </a>
          <Button icon={Wallet} onClick={() => setIsPaying(true)}>
            Checkout
          </Button>
        </div>
      )}

      {isPaying && (
        <PaymentDialog
          cart={cart}
          totals={totals}
          dispatch={dispatch}
          onClose={() => {
            setIsPaying(false)
            setErrors([])
          }}
          onCharge={charge}
          isCharging={checkoutMutation.isPending}
          errors={errors}
        />
      )}
      {completedSale && <ReceiptDialog sale={completedSale} onNewSale={startNewSale} />}
    </div>
  )
}

function IconButton({ label, icon: Icon, onClick, disabled }: { label: string; icon: typeof Plus; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  )
}

/**
 * A barcode scanner behaves like a keyboard: it types the code and presses
 * Enter. So the scanner field is just a small form whose submit looks up the code.
 */
interface BarcodeFormProps {
  inputRef: RefObject<HTMLInputElement | null>
  onFound: (product: Product) => void
}

function BarcodeForm({ inputRef, onFound }: BarcodeFormProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const lookup = useMutation({ mutationFn: lookupProduct })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = code.trim()
    if (!trimmed) return

    lookup.mutate(trimmed, {
      onSuccess: (product) => {
        if (product.stock_quantity < 1) {
          setError(`${product.name} is out of stock.`)
          return
        }
        onFound(product)
        setCode('')
        setError(undefined)
      },
      onError: (lookupError) => setError(toApiError(lookupError).message),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <Input
        ref={inputRef}
        label="Scan or type a barcode / SKU"
        autoFocus
        autoComplete="off"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        error={error}
        className="flex-1"
      />
      <Button type="submit" icon={ScanBarcode} isLoading={lookup.isPending} className={error ? 'mb-6' : undefined}>
        Add
      </Button>
    </form>
  )
}

/** Products shown in the POS grid at once (the API allows up to 100). */
const POS_PAGE_SIZE = 48

function ProductPicker({ onPick }: { onPick: (product: Product) => void }) {
  const formatMoney = useFormatMoney()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  // Only active products can be sold.
  const productsQuery = useProductsQuery({ search: debouncedSearch, categoryId: '', status: 'active', lowStock: false, page: 1, perPage: POS_PAGE_SIZE })
  const meta = productsQuery.data?.meta

  return (
    <div>
      <Input label="Search products" type="search" placeholder="Name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="mt-3">
        <QueryState isPending={productsQuery.isPending} error={productsQuery.error} onRetry={() => productsQuery.refetch()}>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Products">
            {productsQuery.data?.data.map((product) => {
              const outOfStock = product.stock_quantity < 1
              return (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => onPick(product)}
                    disabled={outOfStock}
                    aria-label={`Add ${product.name}`}
                    className="flex h-full w-full flex-col items-start rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-brand-300 hover:shadow disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="font-medium text-slate-900">{product.name}</span>
                    <span className="font-mono text-xs text-slate-500">{product.sku}</span>
                    <span className="mt-2 flex w-full items-center justify-between">
                      <span className="font-semibold tabular-nums text-slate-900">{formatMoney(product.price)}</span>
                      {outOfStock ? <Badge tone="danger">Out of stock</Badge> : <span className="text-xs text-slate-500">{product.stock_quantity} in stock</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {productsQuery.data?.data.length === 0 && <p className="text-sm text-slate-500">No active products match.</p>}
          {/* Never let a product silently "not exist": say when the grid isn't showing everything. */}
          {meta && meta.total > meta.per_page && (
            <p className="mt-3 text-sm text-slate-500">
              Showing {meta.per_page} of {meta.total} products. Search or scan to find the others.
            </p>
          )}
        </QueryState>
      </div>
    </div>
  )
}
