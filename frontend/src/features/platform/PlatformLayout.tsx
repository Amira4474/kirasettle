import { AppLayout } from '../../components/layout/AppLayout'
import type { NavSection } from '../../components/layout/types'
import { UserMenu } from '../auth/UserMenu'

interface PlatformLayoutProps {
  navigation: NavSection[]
}

/** The shared AppLayout for the platform console (admin.localhost). */
export function PlatformLayout({ navigation }: PlatformLayoutProps) {
  return (
    <AppLayout
      navigation={navigation}
      brandSubtitle="Platform Console"
      contextLabel="Platform"
      contextTone="brand"
      userMenu={<UserMenu />}
    />
  )
}
