import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useToast } from '../../components/shared/toast/toastContext'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { applyServerErrors } from '../../lib/forms'
import { toApiError } from '../../lib/http'
import { useAuth } from './authContext'
import { changePasswordSchema, type ChangePasswordFormValues } from './schemas'

interface ChangePasswordDialogProps {
  open: boolean
  onClose: () => void
}

/** The signed-in user sets their own password (e.g. replacing one an admin generated). */
export function ChangePasswordDialog({ open, onClose }: ChangePasswordDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Change password"
      description="You stay signed in here. Any other device signed in to your account will be signed out."
    >
      {/* Rendered only while open, so the fields are empty every time. */}
      {open && <ChangePasswordForm onDone={onClose} />}
    </Dialog>
  )
}

function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const { changePassword } = useAuth()
  const { showToast } = useToast()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current_password: '', password: '', password_confirmation: '' },
  })

  async function onSubmit(values: ChangePasswordFormValues) {
    try {
      await changePassword(values)
      showToast('Your password has been changed.')
      onDone()
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['current_password', 'password', 'password_confirmation'])
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input
        label="Current password"
        type="password"
        autoComplete="current-password"
        autoFocus
        error={errors.current_password?.message}
        {...register('current_password')}
      />
      <Input
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters, with letters and numbers."
        error={errors.password?.message}
        {...register('password')}
      />
      <Input
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        error={errors.password_confirmation?.message}
        {...register('password_confirmation')}
      />
      {errors.root?.server && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {errors.root.server.message}
        </p>
      )}
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Change password
        </Button>
      </div>
    </form>
  )
}
