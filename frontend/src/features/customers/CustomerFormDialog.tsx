import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useToast } from '../../components/shared/toast/toastContext'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { Textarea } from '../../components/ui/Textarea'
import { applyServerErrors } from '../../lib/forms'
import { toApiError } from '../../lib/http'
import { useSaveCustomer } from './queries'
import { customerSchema, type CustomerFormValues } from './schemas'
import type { Customer } from './types'

interface CustomerFormDialogProps {
  open: boolean
  onClose: () => void
  customer?: Customer
}

/** Create and edit, one component (same pattern as categories and products). */
export function CustomerFormDialog({ open, onClose, customer }: CustomerFormDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title={customer ? `Edit ${customer.name}` : 'New customer'}>
      <CustomerForm key={customer?.id ?? 'new'} customer={customer} onDone={onClose} />
    </Dialog>
  )
}

function CustomerForm({ customer, onDone }: { customer?: Customer; onDone: () => void }) {
  const save = useSaveCustomer()
  const { showToast } = useToast()
  const { register, handleSubmit, setError, formState: { errors } } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: customer?.name ?? '', phone: customer?.phone ?? '', email: customer?.email ?? '', notes: customer?.notes ?? '' },
  })

  async function onSubmit(values: CustomerFormValues) {
    try {
      const saved = await save.mutateAsync({ id: customer?.id, values })
      showToast(customer ? `${saved.name} saved.` : `${saved.name} added.`)
      onDone()
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['name', 'phone', 'email', 'notes'])
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input label="Name" autoFocus error={errors.name?.message} {...register('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Phone" inputMode="tel" error={errors.phone?.message} {...register('phone')} />
        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
      </div>
      <Textarea label="Notes" hint="Optional." error={errors.notes?.message} {...register('notes')} />
      {errors.root?.server && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors.root.server.message}</p>}
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onDone} disabled={save.isPending}>Cancel</Button>
        <Button type="submit" isLoading={save.isPending}>{customer ? 'Save changes' : 'Add customer'}</Button>
      </div>
    </form>
  )
}
