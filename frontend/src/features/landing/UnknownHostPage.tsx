import { buildHomeUrl } from '../../app/appContext'
import { Brand } from '../../components/layout/Brand'
import { EmptyState } from '../../components/shared/EmptyState'

interface UnknownHostPageProps {
  hostname: string
  centralDomain: string
}

/** Shown for addresses that are neither the landing page, the console, nor a valid shop. */
export function UnknownHostPage({ hostname, centralDomain }: UnknownHostPageProps) {
  const homeUrl = buildHomeUrl(centralDomain, window.location)

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-4">
      <Brand />
      <div className="w-full max-w-md">
        <EmptyState
          title="Unknown address"
          description={`"${hostname}" is not a KiraSettle shop address.`}
          action={
            <a href={homeUrl} className="text-sm font-medium text-brand-700 hover:text-brand-800">
              Go to KiraSettle home
            </a>
          }
        />
      </div>
    </main>
  )
}
