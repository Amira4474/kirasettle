import type { ReactNode } from 'react'
import { ShieldX } from 'lucide-react'
import { EmptyState } from '../../components/shared/EmptyState'
import { useCurrentUser } from './authContext'
import type { UserRole } from './types'

interface RequireRoleProps {
  roles: readonly UserRole[]
  children: ReactNode
}

/**
 * Shows its children only to the given roles; everyone else sees a
 * "no access" message inside the layout. Use behind <RequireAuth>.
 *
 * Like RequireAuth this is UX only. The API enforces roles itself
 * (Laravel policies, from Milestone 6 onwards).
 */
export function RequireRole({ roles, children }: RequireRoleProps) {
  const user = useCurrentUser()

  if (!roles.includes(user.role)) {
    return (
      <EmptyState
        icon={ShieldX}
        title="You don't have access to this page"
        description="Ask your shop administrator if you need access."
      />
    )
  }

  return children
}
