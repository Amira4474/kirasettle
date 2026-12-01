import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useToast } from '../../components/shared/toast/toastContext'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { applyServerErrors } from '../../lib/forms'
import { toApiError } from '../../lib/http'
import { useSaveCategory } from './queries'
import { categorySchema, type CategoryFormValues } from './schemas'
import type { Category } from './types'

interface CategoryFormDialogProps {
  open: boolean
  onClose: () => void
  /** The category to edit; omit to create a new one. */
  category?: Category
}

/**
 * Create AND edit with one component. The only differences are the title,
 * the starting values and which API call runs, all derived from `category`.
 */
export function CategoryFormDialog({ open, onClose, category }: CategoryFormDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title={category ? 'Edit category' : 'New category'}>
      {/*
        `key` tells React this is a different form when the category changes,
        so it starts over with fresh default values instead of keeping the
        previous category's input.
      */}
      <CategoryForm key={category?.id ?? 'new'} category={category} onDone={onClose} />
    </Dialog>
  )
}

function CategoryForm({ category, onDone }: { category?: Category; onDone: () => void }) {
  const save = useSaveCategory()
  const { showToast } = useToast()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: category?.name ?? '', description: category?.description ?? '' },
  })

  async function onSubmit(values: CategoryFormValues) {
    try {
      const saved = await save.mutateAsync({ id: category?.id, values })
      showToast(category ? `"${saved.name}" saved.` : `"${saved.name}" created.`)
      onDone()
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['name', 'description'])
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input label="Name" placeholder="Beverages" autoFocus error={errors.name?.message} {...register('name')} />
      <Input
        label="Description"
        hint="Optional. Helps staff choose the right category."
        error={errors.description?.message}
        {...register('description')}
      />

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
          {category ? 'Save changes' : 'Create category'}
        </Button>
      </div>
    </form>
  )
}
