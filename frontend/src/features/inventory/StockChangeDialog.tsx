import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { useToast } from '../../components/shared/toast/toastContext'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { applyServerErrors } from '../../lib/forms'
import { toApiError } from '../../lib/http'
import type { Product } from '../products/types'
import { useAdjustStock, useStockIn } from './queries'
import { adjustmentSchema, stockInSchema, type AdjustmentFormValues, type StockInFormValues } from './schemas'

export type StockChangeMode = 'stock-in' | 'adjust'

interface StockChangeDialogProps {
  mode: StockChangeMode
  product: Product
  onClose: () => void
}

/** Common adjustment reasons, offered as suggestions (the user can still type anything). */
const reasonSuggestions = ['Damaged', 'Expired', 'Stock count correction', 'Lost or stolen', 'Returned by customer', 'Found during count']

export function StockChangeDialog({ mode, product, onClose }: StockChangeDialogProps) {
  return (
    <Dialog
      open
      onClose={onClose}
      title={mode === 'stock-in' ? `Receive stock: ${product.name}` : `Adjust stock: ${product.name}`}
      description={`Currently in stock: ${product.stock_quantity}`}
    >
      {mode === 'stock-in' ? <StockInForm product={product} onDone={onClose} /> : <AdjustmentForm product={product} onDone={onClose} />}
    </Dialog>
  )
}

/** "New stock: 34". Integer arithmetic on counts is safe in JS, unlike money. Only a preview; the server decides. */
function NewStockPreview({ current, change }: { current: number; change: number }) {
  const next = current + change
  return (
    <p className={`text-sm ${next < 0 ? 'text-red-600' : 'text-slate-600'}`} aria-live="polite">
      New stock: <span className="font-semibold tabular-nums">{next}</span>
      {next < 0 && ' (can’t go below zero)'}
    </p>
  )
}

function StockInForm({ product, onDone }: { product: Product; onDone: () => void }) {
  const stockIn = useStockIn()
  const { showToast } = useToast()
  const { register, handleSubmit, setError, control, formState: { errors } } = useForm<StockInFormValues>({
    resolver: zodResolver(stockInSchema),
    defaultValues: { quantity: '', note: '' },
  })
  const quantity = Number(useWatch({ control, name: 'quantity' })) || 0

  async function onSubmit(values: StockInFormValues) {
    try {
      const result = await stockIn.mutateAsync({ productId: product.id, values })
      showToast(`Received ${values.quantity} × ${product.name}. Stock is now ${result.data.balance_after}.`)
      onDone()
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['quantity', 'note'])
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input label="Quantity received" inputMode="numeric" autoFocus error={errors.quantity?.message} {...register('quantity')} />
      <Input label="Note" hint="Optional, e.g. supplier invoice number." error={errors.note?.message} {...register('note')} />
      <NewStockPreview current={product.stock_quantity} change={quantity} />
      <FormFooter onCancel={onDone} isPending={stockIn.isPending} submitLabel="Receive stock" serverError={errors.root?.server?.message} />
    </form>
  )
}

function AdjustmentForm({ product, onDone }: { product: Product; onDone: () => void }) {
  const adjust = useAdjustStock()
  const { showToast } = useToast()
  const { register, handleSubmit, setError, control, formState: { errors } } = useForm<AdjustmentFormValues>({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: { direction: 'remove', quantity: '', reason: '' },
  })
  const [direction, quantity] = useWatch({ control, name: ['direction', 'quantity'] })
  const change = (Number(quantity) || 0) * (direction === 'remove' ? -1 : 1)

  async function onSubmit(values: AdjustmentFormValues) {
    try {
      const result = await adjust.mutateAsync({ productId: product.id, values })
      showToast(`${product.name} adjusted. Stock is now ${result.data.balance_after}.`)
      onDone()
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['quantity', 'reason'])
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Change"
          options={[
            { value: 'remove', label: 'Remove from stock' },
            { value: 'add', label: 'Add to stock' },
          ]}
          {...register('direction')}
        />
        <Input label="Quantity" inputMode="numeric" autoFocus error={errors.quantity?.message} {...register('quantity')} />
      </div>
      {/* <datalist> gives native suggestions for a free-text input. */}
      <Input label="Reason" list="adjustment-reasons" error={errors.reason?.message} {...register('reason')} />
      <datalist id="adjustment-reasons">
        {reasonSuggestions.map((reason) => (
          <option key={reason} value={reason} />
        ))}
      </datalist>
      <NewStockPreview current={product.stock_quantity} change={change} />
      <FormFooter onCancel={onDone} isPending={adjust.isPending} submitLabel="Save adjustment" serverError={errors.root?.server?.message} />
    </form>
  )
}

interface FormFooterProps {
  onCancel: () => void
  isPending: boolean
  submitLabel: string
  serverError?: string
}

function FormFooter({ onCancel, isPending, submitLabel, serverError }: FormFooterProps) {
  return (
    <>
      {serverError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </p>
      )}
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isPending}>
          {submitLabel}
        </Button>
      </div>
    </>
  )
}
