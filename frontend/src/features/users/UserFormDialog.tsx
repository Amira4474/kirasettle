import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useToast } from '../../components/shared/toast/toastContext'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { applyServerErrors } from '../../lib/forms'
import { toApiError } from '../../lib/http'
import { OneTimePassword } from './OneTimePassword'
import { useCreateUser, useUpdateUser } from './queries'
import { userSchema, type UserFormValues } from './schemas'
import type { StaffUser } from './types'

interface UserFormDialogProps {
  user?: StaffUser
  /** Editing your own account: role and active can't be changed (the API refuses too). */
  isSelf: boolean
  onClose: () => void
}

export function UserFormDialog({ user, isSelf, onClose }: UserFormDialogProps) {
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null)

  return (
    <Dialog open onClose={onClose} title={created ? 'Account created' : user ? `Edit ${user.name}` : 'New staff account'}>
      {created ? (
        <OneTimePassword email={created.email} password={created.password} onDone={onClose} />
      ) : (
        <UserForm user={user} isSelf={isSelf} onCreated={setCreated} onDone={onClose} />
      )}
    </Dialog>
  )
}

interface UserFormProps {
  user?: StaffUser
  isSelf: boolean
  onCreated: (created: { email: string; password: string }) => void
  onDone: () => void
}

function UserForm({ user, isSelf, onCreated, onDone }: UserFormProps) {
  const createUser = useCreateUser()
  const updateUser = useUpdateUser()
  const { showToast } = useToast()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: { name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? 'cashier', is_active: user?.is_active ?? true },
  })

  async function onSubmit(values: UserFormValues) {
    try {
      if (user) {
        await updateUser.mutateAsync({ id: user.id, values })
        showToast(`${values.name} saved.`)
        onDone()
      } else {
        const result = await createUser.mutateAsync(values)
        showToast(`${result.data.name} can now sign in.`)
        onCreated({ email: result.data.email, password: result.password })
      }
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['name', 'email', 'role', 'is_active'])
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input label="Name" autoFocus error={errors.name?.message} {...register('name')} />
      <Input label="Email" type="email" hint="Used to sign in." error={errors.email?.message} {...register('email')} />
      <Select
        label="Role"
        options={[
          { value: 'cashier', label: 'Cashier: point of sale, own sales, read-only catalogue' },
          { value: 'admin', label: 'Administrator: everything, including users and reports' },
        ]}
        disabled={isSelf}
        error={errors.role?.message}
        {...register('role')}
      />
      {user && (
        <Checkbox
          label="Active"
          hint={isSelf ? "You can't deactivate your own account." : 'Inactive staff are signed out and cannot sign in. Their sales stay on record.'}
          disabled={isSelf}
          {...register('is_active')}
        />
      )}
      {errors.is_active && <p className="text-xs font-medium text-red-600">{errors.is_active.message}</p>}
      {!user && <p className="text-xs text-slate-500">A password is generated and shown once after creating the account.</p>}
      {errors.root?.server && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors.root.server.message}</p>}
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>Cancel</Button>
        <Button type="submit" isLoading={isSubmitting}>{user ? 'Save changes' : 'Create account'}</Button>
      </div>
    </form>
  )
}
