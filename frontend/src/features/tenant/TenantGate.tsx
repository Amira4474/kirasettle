import { useEffect, useState, type ReactNode } from 'react'
import { Spinner } from '../../components/ui/Spinner'
import { toApiError } from '../../lib/http'
import { fetchCurrentTenant } from './tenant.api'
import { TenantContext } from './tenantContext'
import { TenantUnavailablePage, type UnavailableReason } from './TenantUnavailablePage'
import type { Tenant } from './types'

type GateState =
  | { status: 'loading' }
  | { status: 'ready'; tenant: Tenant }
  | { status: 'unavailable'; reason: UnavailableReason; message: string }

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
 * renders the app when the shop exists and is active. Otherwise it shows a
 * full-page explanation.
 *
 * The same loading/success/error pattern as HealthStatusCard. Milestone 6
 * replaces this hand-written fetching with TanStack Query.
 */
export function TenantGate({ tenantSlug, centralDomain, children }: TenantGateProps) {
  const [state, setState] = useState<GateState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    fetchCurrentTenant(controller.signal)
      .then((tenant) => setState({ status: 'ready', tenant }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const apiError = toApiError(error)
        setState({ status: 'unavailable', reason: reasonFor(apiError.code), message: apiError.message })
      })

    return () => controller.abort()
  }, [])

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 text-sm text-slate-500">
        <Spinner /> Loading shop…
      </div>
    )
  }

  if (state.status === 'unavailable') {
    return (
      <TenantUnavailablePage
        reason={state.reason}
        message={state.message}
        tenantSlug={tenantSlug}
        centralDomain={centralDomain}
      />
    )
  }

  // React 19: a Context object can be rendered directly as its own provider.
  // Everything inside `children` can now call useTenant().
  return <TenantContext value={state.tenant}>{children}</TenantContext>
}
