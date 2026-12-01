import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { Check, Copy, KeyRound } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Input } from '../../../components/ui/Input'
import { useToast } from '../../../components/shared/toast/toastContext'
import { applyServerErrors } from '../../../lib/forms'
import { toApiError } from '../../../lib/http'
import { useCreateTenant } from '../queries'
import { createTenantSchema, type CreateTenantFormValues } from '../schemas'
import type { CreatedTenant } from '../types'

interface CreateTenantDialogProps {
  open: boolean
  onClose: () => void
}

/**
 * Two steps in one dialog: the form, then (after success) the first admin's
 * credentials. The password exists only in this response: it is shown once
 * and never stored in the browser.
 */
export function CreateTenantDialog({ open, onClose }: CreateTenantDialogProps) {
  const [created, setCreated] = useState<CreatedTenant | null>(null)

  function handleClose() {
    setCreated(null) // forget the password as soon as the dialog closes
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={created ? 'Shop created' : 'New shop'}
      description={created ? undefined : 'Creates the shop, its own database and its first administrator.'}
    >
      {created ? <CreatedCredentials created={created} onDone={handleClose} /> : <CreateTenantForm onCreated={setCreated} onCancel={handleClose} />}
    </Dialog>
  )
}

function CreateTenantForm({ onCreated, onCancel }: { onCreated: (created: CreatedTenant) => void; onCancel: () => void }) {
  const createTenant = useCreateTenant()
  const { showToast } = useToast()
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<CreateTenantFormValues>({
    resolver: zodResolver(createTenantSchema),
    defaultValues: { id: '', name: '', admin_name: '', admin_email: '' },
  })

  // useWatch subscribes to one field and re-renders when it changes: used for
  // the live "the shop will open at…" preview.
  const id = useWatch({ control, name: 'id' }).trim().toLowerCase()

  async function onSubmit(values: CreateTenantFormValues) {
    try {
      // mutateAsync returns a promise, so the form's isSubmitting stays true while provisioning runs.
      const created = await createTenant.mutateAsync(values)
      showToast(`Shop "${created.data.name}" is ready.`)
      onCreated(created)
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['id', 'name', 'admin_name', 'admin_email'])
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input label="Shop name" placeholder="Acme Mart" error={errors.name?.message} {...register('name')} />
      <Input
        label="Shop address"
        placeholder="acme-mart"
        autoComplete="off"
        hint={id ? `The shop will open at http://${id}.localhost` : 'Lowercase letters, numbers and hyphens.'}
        error={errors.id?.message}
        {...register('id')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Admin name" error={errors.admin_name?.message} {...register('admin_name')} />
        <Input label="Admin email" type="email" error={errors.admin_email?.message} {...register('admin_email')} />
      </div>

      {errors.root?.server && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {errors.root.server.message}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={createTenant.isPending}>
          Cancel
        </Button>
        <Button type="submit" isLoading={createTenant.isPending}>
          {createTenant.isPending ? 'Setting up the shop…' : 'Create shop'}
        </Button>
      </div>
    </form>
  )
}

function CreatedCredentials({ created, onDone }: { created: CreatedTenant; onDone: () => void }) {
  const [copied, setCopied] = useState(false)
  const loginUrl = `${created.data.url}/login`

  async function copyCredentials() {
    await navigator.clipboard.writeText(`${loginUrl}\nEmail: ${created.admin.email}\nPassword: ${created.admin.password}`)
    setCopied(true)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="flex items-center gap-2 font-medium">
          <KeyRound className="size-4" aria-hidden="true" /> Copy these details now
        </p>
        <p className="mt-1">The password is shown only once. Send it to the shop's administrator securely.</p>
      </div>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-slate-500">Sign in at</dt>
        <dd className="font-medium text-slate-900">{loginUrl}</dd>
        <dt className="text-slate-500">Email</dt>
        <dd className="font-medium text-slate-900">{created.admin.email}</dd>
        <dt className="text-slate-500">Password</dt>
        <dd className="font-mono font-medium text-slate-900">{created.admin.password}</dd>
      </dl>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" icon={copied ? Check : Copy} onClick={copyCredentials}>
          {copied ? 'Copied' : 'Copy details'}
        </Button>
        <Button onClick={onDone}>Done</Button>
      </div>
    </div>
  )
}
