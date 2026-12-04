import { Ban, Clock, SearchX, WifiOff, type LucideIcon } from 'lucide-react'
import { buildHomeUrl } from '../../app/appContext'
import { Brand } from '../../components/layout/Brand'
import { Button } from '../../components/ui/Button'

export type UnavailableReason = 'not_found' | 'suspended' | 'unavailable' | 'error'

interface ReasonContent {
  icon: LucideIcon
  title: string
  description: (slug: string) => string
}

/*
 * Record<UnavailableReason, ...> again: one entry per reason, enforced by TypeScript.
 * `satisfies` checks the object against the type while keeping its exact shape.
 */
const content = {
  not_found: {
    icon: SearchX,
    title: 'Shop not found',
    description: (slug) => `There is no KiraSettle shop at "${slug}". Check the address and try again.`,
  },
  suspended: {
    icon: Ban,
    title: 'Shop suspended',
    description: () => 'This shop has been suspended. Please contact KiraSettle support.',
  },
  unavailable: {
    icon: Clock,
    title: 'Shop not available yet',
    description: () => 'This shop is still being set up. Please try again in a few minutes.',
  },
  error: {
    icon: WifiOff,
    title: 'Cannot reach KiraSettle',
    description: () => 'The server could not be reached. Check your connection and try again.',
  },
} satisfies Record<UnavailableReason, ReasonContent>

interface TenantUnavailablePageProps {
  reason: UnavailableReason
  /** The server's message, shown only for unexpected errors. */
  message: string
  tenantSlug: string
  centralDomain: string
}

export function TenantUnavailablePage({ reason, message, tenantSlug, centralDomain }: TenantUnavailablePageProps) {
  const { icon: Icon, title, description } = content[reason]

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-4">
      <Brand />
      <div role="alert" className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100">
          <Icon className="size-6 text-slate-500" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-600">{description(tenantSlug)}</p>
        {reason === 'error' && <p className="mt-2 text-xs text-slate-500">{message}</p>}

        <div className="mt-6 flex justify-center gap-3">
          {(reason === 'error' || reason === 'unavailable') && (
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Try again
            </Button>
          )}
          <a
            href={buildHomeUrl(centralDomain, window.location)}
            className="inline-flex h-10 items-center px-4 text-sm font-medium text-brand-700 hover:text-brand-800"
          >
            Go to KiraSettle home
          </a>
        </div>
      </div>
    </main>
  )
}
