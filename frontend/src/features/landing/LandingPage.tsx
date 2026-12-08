import { useRef, useState } from 'react'
import { buildSubdomainUrl, PLATFORM_SUBDOMAIN } from '../../app/appContext'
import { About } from './sections/About'
import { CallToAction } from './sections/CallToAction'
import { Faq } from './sections/Faq'
import { Features } from './sections/Features'
import { Hero } from './sections/Hero'
import { HowItWorks } from './sections/HowItWorks'
import { Pricing } from './sections/Pricing'
import { Showcase } from './sections/Showcase'
import { SiteFooter } from './sections/SiteFooter'
import { SiteNav } from './sections/SiteNav'
import { Testimonials } from './sections/Testimonials'
import { ShopSignInDialog } from './ShopSignInDialog'
import type { ShopSignInRole } from './shopSignIn'
import { useScrollReveal } from './useScrollReveal'

interface LandingPageProps {
  centralDomain: string
}

/**
 * The public KiraSettle website on the bare domain (localhost).
 *
 * Every "sign in" button opens the same dialog, which asks for the shop code
 * and then sends the visitor to that shop's login page. The platform console
 * is only a small icon in the footer.
 */
export function LandingPage({ centralDomain }: LandingPageProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [signInRole, setSignInRole] = useState<ShopSignInRole | null>(null)
  const consoleUrl = buildSubdomainUrl(PLATFORM_SUBDOMAIN, centralDomain, window.location)

  useScrollReveal(rootRef)

  return (
    <div ref={rootRef} id="top" className="min-h-screen bg-white text-slate-800">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <SiteNav onSignIn={setSignInRole} />

      <main id="main">
        <Hero onSignIn={setSignInRole} />
        <Features />
        <Showcase />
        <HowItWorks />
        <Pricing />
        <Testimonials />
        <About />
        <Faq />
        <CallToAction onSignIn={setSignInRole} />
      </main>

      <SiteFooter consoleUrl={consoleUrl} onSignIn={setSignInRole} />

      <ShopSignInDialog role={signInRole} centralDomain={centralDomain} onClose={() => setSignInRole(null)} />
    </div>
  )
}
