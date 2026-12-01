import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { QueryState } from '../../components/shared/QueryState'
import { useToast } from '../../components/shared/toast/toastContext'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { applyServerErrors } from '../../lib/forms'
import { toApiError } from '../../lib/http'
import { useCategoryOptionsQuery } from '../categories/queries'
import type { Category } from '../categories/types'
import { useSaveProduct } from './queries'
import { productSchema, type ProductFormValues } from './schemas'
import type { Product } from './types'

interface ProductFormDialogProps {
  open: boolean
  onClose: () => void
  product?: Product
}

const formFields = ['name', 'sku', 'barcode', 'category_id', 'price', 'cost', 'reorder_level', 'description', 'is_active'] as const

/** Product → the strings the inputs hold. */
function toFormValues(product?: Product): ProductFormValues {
  return {
    name: product?.name ?? '',
    sku: product?.sku ?? '',
    barcode: product?.barcode ?? '',
    category_id: product ? String(product.category.id) : '',
    price: product?.price ?? '',
    cost: product?.cost ?? '',
    reorder_level: String(product?.reorder_level ?? 5),
    description: product?.description ?? '',
    is_active: product?.is_active ?? true,
  }
}

export function ProductFormDialog({ open, onClose, product }: ProductFormDialogProps) {
  const categoriesQuery = useCategoryOptionsQuery()

  return (
    <Dialog open={open} onClose={onClose} title={product ? `Edit ${product.name}` : 'New product'}>
      {/*
        Mount the form only once the categories are loaded. React Hook Form
        sets the <select>'s value when the form mounts; if the matching
        <option> didn't exist yet, the browser would silently reset it to "".
      */}
      <QueryState isPending={categoriesQuery.isPending} error={categoriesQuery.error} onRetry={() => categoriesQuery.refetch()}>
        {categoriesQuery.data && (
          <ProductForm key={product?.id ?? 'new'} product={product} categories={categoriesQuery.data} onDone={onClose} />
        )}
      </QueryState>
    </Dialog>
  )
}

interface ProductFormProps {
  product?: Product
  categories: Category[]
  onDone: () => void
}

function ProductForm({ product, categories, onDone }: ProductFormProps) {
  const save = useSaveProduct()
  const { showToast } = useToast()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ProductFormValues>({ resolver: zodResolver(productSchema), defaultValues: toFormValues(product) })

  const categoryOptions = [
    { value: '', label: 'Choose a category' },
    ...categories.map((category) => ({ value: String(category.id), label: category.name })),
  ]

  async function onSubmit(values: ProductFormValues) {
    try {
      const saved = await save.mutateAsync({ id: product?.id, values })
      showToast(product ? `"${saved.name}" saved.` : `"${saved.name}" created.`)
      onDone()
    } catch (error) {
      applyServerErrors(toApiError(error), setError, formFields)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input label="Name" autoFocus error={errors.name?.message} {...register('name')} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="SKU" hint="Your own product code." error={errors.sku?.message} {...register('sku')} />
        <Input label="Barcode" hint="Optional. Printed on the item." error={errors.barcode?.message} {...register('barcode')} />
      </div>

      <div>
        <Select
          label="Category"
          options={categoryOptions}
          error={errors.category_id?.message}
          {...register('category_id')}
        />
        {categories.length === 0 && (
          <p className="mt-1.5 text-xs text-slate-500">Create a category first, on the Categories page.</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {/* inputMode="decimal" shows a number keypad on phones while keeping the value a string. */}
        <Input label="Price" inputMode="decimal" placeholder="0.00" error={errors.price?.message} {...register('price')} />
        <Input label="Cost" inputMode="decimal" placeholder="Optional" hint="Admins only." error={errors.cost?.message} {...register('cost')} />
        <Input label="Reorder level" inputMode="numeric" hint="Low stock at or below." error={errors.reorder_level?.message} {...register('reorder_level')} />
      </div>

      <Input label="Description" hint="Optional." error={errors.description?.message} {...register('description')} />
      <Checkbox label="Active" hint="Inactive products are hidden from the point of sale." {...register('is_active')} />

      {product && (
        <p className="text-xs text-slate-500">
          Stock ({product.stock_quantity}) is changed on the Inventory page, so every change is recorded.
        </p>
      )}

      {errors.root?.server && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {errors.root.server.message}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onDone} disabled={save.isPending}>
          Cancel
        </Button>
        <Button type="submit" isLoading={save.isPending}>
          {product ? 'Save changes' : 'Create product'}
        </Button>
      </div>
    </form>
  )
}
