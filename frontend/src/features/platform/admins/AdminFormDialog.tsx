import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useToast } from '../../../components/shared/toast/toastContext'
import { Button } from '../../../components/ui/Button'
import { Checkbox } from '../../../components/ui/Checkbox'
import { Dialog } from '../../../components/ui/Dialog'
import { Input } from '../../../components/ui/Input'
import { applyServerErrors } from '../../../lib/forms'
import { toApiError } from '../../../lib/http'
import { OneTimePassword } from '../../users/OneTimePassword'
import { useCreateAdmin, useUpdateAdmin } from '../queries'
import { platformAdminSchema, type PlatformAdminFormValues } from '../schemas'
import type { PlatformAdminAccount } from '../types'

interface AdminFormDialogProps {
  admin?: PlatformAdminAccount
  /** Editing your own account: you can't deactivate yourself (the API refuses too). */
  isSelf: boolean
  onClose: () => void
}

export function AdminFormDialog({ admin, isSelf, onClose }: AdminFormDialogProps) {
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null)

  return (
    <Dialog
      open
      onClose={onClose}
      title={created ? 'Platform admin added' : admin ? `Edit ${admin.name}` : 'Add platform admin'}
      description={created || admin ? undefined : 'They can manage every shop: create, suspend and delete shops, and run migrations.'}
    >
      {created ? (
        <OneTimePassword email={created.email} password={created.password} onDone={onClose} />
      ) : (
        <AdminForm admin={admin} isSelf={isSelf} onCreated={setCreated} onDone={onClose} />
      )}
    </Dialog>
  )
}

interface AdminFormProps {
  admin?: PlatformAdminAccount
  isSelf: boolean
  onCreated: (created: { email: string; password: string }) => void
  onDone: () => void
}

function AdminForm({ admin, isSelf, onCreated, onDone }: AdminFormProps) {
  const createAdmin = useCreateAdmin()
  const updateAdmin = useUpdateAdmin()
  const { showToast } = useToast()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<PlatformAdminFormValues>({
    resolver: zodResolver(platformAdminSchema),
    defaultValues: { name: admin?.name ?? '', email: admin?.email ?? '', is_active: admin?.is_active ?? true },
  })

  async function onSubmit(values: PlatformAdminFormValues) {
    try {
      if (admin) {
        await updateAdmin.mutateAsync({ id: admin.id, values })
        showToast(`${values.name} saved.`)
        onDone()
      } else {
        const result = await createAdmin.mutateAsync(values)
        showToast(`${result.data.name} can now sign in to the console.`)
        onCreated({ email: result.data.email, password: result.password })
      }
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['name', 'email', 'is_active'])
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input label="Name" autoFocus error={errors.name?.message} {...register('name')} />
      <Input label="Email" type="email" hint="Used to sign in." error={errors.email?.message} {...register('email')} />
      {admin && (
        <Checkbox
          label="Active"
          hint={isSelf ? "You can't deactivate your own account." : 'Inactive admins are signed out and cannot sign in. Their actions stay in the audit log.'}
          disabled={isSelf}
          {...register('is_active')}
        />
      )}
      {errors.is_active && <p className="text-xs font-medium text-red-600">{errors.is_active.message}</p>}
      {!admin && <p className="text-xs text-slate-500">A password is generated and shown once. They can change it after signing in.</p>}
      {errors.root?.server && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors.root.server.message}</p>}
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>Cancel</Button>
        <Button type="submit" isLoading={isSubmitting}>{admin ? 'Save changes' : 'Add admin'}</Button>
      </div>
    </form>
  )
}
