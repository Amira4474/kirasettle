import { AppLayout } from '../../components/layout/AppLayout'
import type { NavSection } from '../../components/layout/types'
import { useTenant } from './tenantContext'

interface TenantLayoutProps {
  navigation: NavSection[]
}

/** The shared AppLayout, labelled with the current shop's real name from the API. */
export function TenantLayout({ navigation }: TenantLayoutProps) {
  const tenant = useTenant()

  return (
    <AppLayout
      navigation={navigation}
      brandSubtitle={tenant.name}
      contextLabel={`Shop: ${tenant.id}`}
      contextTone="neutral"
    />
  )
}
