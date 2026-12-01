import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Input } from '../../../components/ui/Input'
import { toApiError } from '../../../lib/http'
import { useDeleteTenant } from '../queries'
import type { PlatformTenant } from '../types'

interface DeleteTenantDialogProps {
  tenant: PlatformTenant
  open: boolean
  onClose: () => void
  onDeleted: () => void
}

/**
 * "Type the shop address to confirm": a deliberate speed bump for an action
 * that permanently destroys a shop's database. The server checks it again.
 */
export function DeleteTenantDialog({ tenant, open, onClose, onDeleted }: DeleteTenantDialogProps) {
  const [confirmation, setConfirmation] = useState('')
  const deleteTenant = useDeleteTenant()
  const matches = confirmation === tenant.id

  function handleClose() {
    setConfirmation('')
    deleteTenant.reset()
    onClose()
  }

  function handleDelete() {
    deleteTenant.mutate({ id: tenant.id, confirm: confirmation }, { onSuccess: onDeleted })
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={`Delete ${tenant.name}?`}
      description="This permanently deletes the shop, its database and all of its data. It cannot be undone."
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={deleteTenant.isPending}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={!matches} isLoading={deleteTenant.isPending}>
            Delete permanently
          </Button>
        </>
      }
    >
      <Input
        label={`Type "${tenant.id}" to confirm`}
        autoComplete="off"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        error={deleteTenant.error ? toApiError(deleteTenant.error).message : undefined}
      />
    </Dialog>
  )
}
