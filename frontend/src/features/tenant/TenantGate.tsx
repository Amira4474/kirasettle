import type { ReactNode } from 'react'
import { Spinner } from '../../components/ui/Spinner'
import { toApiError } from '../../lib/http'
import { useCurrentTenantQuery } from './queries'
import { TenantContext } from './tenantContext'
import { TenantUnavailablePage, type UnavailableReason } from './TenantUnavailablePage'

/** Maps an API error to which screen to show. */
function reasonFor(code: string | undefined): UnavailableReason {
  switch (code) {
    case 'tenant_not_found':
      return 'not_found'
    case 'tenant_suspended':
      return 'suspended'
    case 'tenant_unavailable':
      return 'unavailable'
    default:
      return 'error' // network problem or unexpected server error
  }
}

interface TenantGateProps {
  tenantSlug: string
  centralDomain: string
  /** The tenant app; rendered only once the tenant is loaded and active. */
  children: ReactNode
}

/**
 * Wraps the whole tenant app. It asks the API which shop this is, and only
 * renders the app when the shop exists and is active.
 *
 * Refactored in Milestone 10 from useEffect + useState + AbortController to
 * one useQuery: the loading/error/cancel handling now comes from TanStack
 * Query, and the shop lives in the cache, so saving the settings page can
 * update its name and currency everywhere at once.
 */
export function TenantGate({ tenantSlug, centralDomain, children }: TenantGateProps) {
  const tenantQuery = useCurrentTenantQuery()

  if (tenantQuery.isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 text-sm text-slate-500">
        <Spinner /> Loading shop…
      </div>
    )
  }

  if (tenantQuery.isError) {
    const apiError = toApiError(tenantQuery.error)
    return (
      <TenantUnavailablePage
        reason={reasonFor(apiError.code)}
        message={apiError.message}
        tenantSlug={tenantSlug}
        centralDomain={centralDomain}
      />
    )
  }

  // React 19: a Context object can be rendered directly as its own provider.
  return <TenantContext value={tenantQuery.data}>{children}</TenantContext>
}
