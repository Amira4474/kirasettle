import { useState } from 'react'
import { KeyRound, LogOut } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { useAuth, useCurrentUser } from './authContext'
import { ChangePasswordDialog } from './ChangePasswordDialog'
import type { UserRole } from './types'

const roleLabels: Record<UserRole, string> = {
  admin: 'Administrator',
  cashier: 'Cashier',
  platform_admin: 'Platform admin',
}

/** "AO" for "Acme Owner": the first letters of the first two words. */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}

/** Signed-in user's name, role, change-password and sign-out buttons, for the top bar. */
export function UserMenu() {
  const user = useCurrentUser()
  const { logout } = useAuth()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  async function handleSignOut() {
    setIsSigningOut(true)
    await logout() // the auth state becomes "guest" and RequireAuth redirects to /login
  }

  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-medium text-slate-900">{user.name}</p>
        <p className="text-xs text-slate-500">{roleLabels[user.role]}</p>
      </div>
      <div
        className="flex size-9 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800"
        aria-hidden="true"
      >
        {initials(user.name)}
      </div>
      <Button variant="ghost" size="sm" icon={KeyRound} title="Change password" onClick={() => setIsChangingPassword(true)}>
        <span className="sr-only">Change password</span>
      </Button>
      <Button variant="ghost" size="sm" icon={LogOut} isLoading={isSigningOut} onClick={handleSignOut}>
        <span className="sr-only sm:not-sr-only">Sign out</span>
      </Button>
      <ChangePasswordDialog open={isChangingPassword} onClose={() => setIsChangingPassword(false)} />
    </div>
  )
}
