import { useState, type FormEvent } from 'react'
import { LogIn } from 'lucide-react'
import { isValidTenantSlug } from '../../app/appContext'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { buildShopLoginUrl, SHOP_SIGN_IN_LABELS, type ShopSignInRole } from './shopSignIn'

interface ShopSignInDialogProps {
  /** null = closed. */
  role: ShopSignInRole | null
  centralDomain: string
  onClose: () => void
}

/**
 * Asks for the shop code before sending a shop admin or staff member to their
 * shop's login page. Every shop is its own subdomain (and its own database),
 * so the code is required: without it we don't know where to sign in.
 */
export function ShopSignInDialog({ role, centralDomain, onClose }: ShopSignInDialogProps) {
  const [shopCode, setShopCode] = useState('')
  const [error, setError] = useState<string | undefined>()

  function close() {
    setShopCode('')
    setError(undefined)
    onClose()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!role) return
    const code = shopCode.trim().toLowerCase()

    if (!code) {
      setError('Enter your shop code.')
      return
    }
    if (!isValidTenantSlug(code)) {
      setError('Use lowercase letters, numbers and hyphens, e.g. "acme-mart".')
      return
    }

    // Another subdomain is another origin, so this has to be a full navigation.
    window.location.assign(buildShopLoginUrl(code, role, centralDomain, window.location))
  }

  const preview = shopCode.trim().toLowerCase()

  return (
    <Dialog
      open={role !== null}
      onClose={close}
      title={role ? SHOP_SIGN_IN_LABELS[role] : ''}
      description="Enter the shop code your administrator gave you."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Shop code"
          placeholder="acme-mart"
          autoComplete="organization"
          autoFocus
          required
          value={shopCode}
          onChange={(event) => {
            setShopCode(event.target.value)
            setError(undefined)
          }}
          error={error}
          hint={preview ? `Signs in at ${preview}.${centralDomain}` : `Your shop's address is code.${centralDomain}`}
        />
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" icon={LogIn}>
            Continue
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
