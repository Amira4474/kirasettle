import { useState, type FormEvent } from 'react'
import { ArrowRight, ShieldCheck, Store } from 'lucide-react'
import { buildSubdomainUrl, isValidTenantSlug, PLATFORM_SUBDOMAIN } from '../../app/appContext'
import { Brand } from '../../components/layout/Brand'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'

interface LandingPageProps {
  centralDomain: string
}

/** Shown on the bare domain (localhost): links to the platform console or a shop. */
export function LandingPage({ centralDomain }: LandingPageProps) {
  // A *controlled* input: React state holds the value, and the input displays
  // whatever the state says. Every keystroke updates state, which re-renders.
  // (Milestone 4 switches forms to React Hook Form.)
  const [shop, setShop] = useState('')
  const [error, setError] = useState<string | undefined>()

  const platformUrl = buildSubdomainUrl(PLATFORM_SUBDOMAIN, centralDomain, window.location)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser's own form submit (a full page reload)
    const slug = shop.trim().toLowerCase()

    if (!isValidTenantSlug(slug)) {
      setError('Use lowercase letters, numbers and hyphens, e.g. "acme-mart".')
      return
    }

    // Another subdomain is another origin, so this has to be a full navigation.
    window.location.assign(buildSubdomainUrl(slug, centralDomain, window.location))
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Brand subtitle="Retail POS & Inventory" />
      <h1 className="mt-8 max-w-xl text-center text-3xl font-semibold tracking-tight text-slate-900">
        Point of sale and stock control for growing shops
      </h1>

      <div className="mt-10 grid w-full max-w-3xl gap-6 md:grid-cols-2">
        <Card title="Go to your shop" description={`Each shop has its own address: name.${centralDomain}`}>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Shop address"
              placeholder="acme-mart"
              autoComplete="off"
              value={shop}
              onChange={(event) => {
                setShop(event.target.value)
                setError(undefined)
              }}
              error={error}
              hint={shop ? `Opens ${shop.trim().toLowerCase()}.${centralDomain}` : undefined}
            />
            <Button type="submit" icon={Store} className="w-full">
              Open shop
            </Button>
          </form>
        </Card>

        <Card title="Platform console" description="For KiraSettle staff who manage tenant shops.">
          <div className="flex h-full flex-col justify-between gap-4">
            <p className="text-sm text-slate-600">
              Create tenants, run database migrations and monitor the platform.
            </p>
            <a
              href={platformUrl}
              className="inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:text-brand-800"
            >
              <ShieldCheck className="size-4" aria-hidden="true" />
              Open platform console
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </Card>
      </div>
    </main>
  )
}
