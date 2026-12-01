import { AppLayout } from '../../components/layout/AppLayout'
import { filterNavigation } from '../../components/layout/navigation'
import type { NavSection } from '../../components/layout/types'
import { useCurrentUser } from '../auth/authContext'
import { UserMenu } from '../auth/UserMenu'
import { useTenant } from './tenantContext'

interface TenantLayoutProps {
  navigation: NavSection[]
}

/**
 * The shared AppLayout for a shop: its real name from the API, the sidebar
 * filtered to what the signed-in user's role may open, and the user menu.
 */
export function TenantLayout({ navigation }: TenantLayoutProps) {
  const tenant = useTenant()
  const user = useCurrentUser()

  return (
    <AppLayout
      navigation={filterNavigation(navigation, user.role)}
      brandSubtitle={tenant.name}
      contextLabel={`Shop: ${tenant.id}`}
      contextTone="neutral"
      userMenu={<UserMenu />}
    />
  )
}
