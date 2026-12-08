import { KeyRound } from 'lucide-react'
import type { ShopSignInRole } from '../shopSignIn'
import { Logo } from './Logo'

/** Read once when the module loads, not on every render. */
const CURRENT_YEAR = new Date().getFullYear()

interface SiteFooterProps {
  consoleUrl: string
  onSignIn: (role: ShopSignInRole) => void
}

export function SiteFooter({ consoleUrl, onSignIn }: SiteFooterProps) {
  const linkClass = 'hover:text-brand-700'

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-slate-600">Point of sale and inventory for retail shops, from a single kiosk to a busy mini market.</p>
        </div>

        <nav aria-label="Product">
          <h2 className="font-display text-sm font-bold tracking-wider text-slate-900 uppercase">Product</h2>
          <ul className="mt-4 space-y-2.5 text-slate-600">
            <li><a href="#features" className={linkClass}>Features</a></li>
            <li><a href="#tour" className={linkClass}>Tour</a></li>
            <li><a href="#how-it-works" className={linkClass}>How it works</a></li>
            <li><a href="#pricing" className={linkClass}>Pricing</a></li>
          </ul>
        </nav>

        <nav aria-label="Company">
          <h2 className="font-display text-sm font-bold tracking-wider text-slate-900 uppercase">Company</h2>
          <ul className="mt-4 space-y-2.5 text-slate-600">
            <li><a href="#about" className={linkClass}>About</a></li>
            <li><a href="#stories" className={linkClass}>Stories</a></li>
            <li><a href="#faq" className={linkClass}>Questions</a></li>
            <li>
              <button type="button" onClick={() => onSignIn('admin')} className={linkClass}>
                Shop admin sign in
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onSignIn('staff')} className={linkClass}>
                Staff sign in
              </button>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-slate-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-sm text-slate-500">© {CURRENT_YEAR} KiraSettle. All rights reserved.</p>

          <div className="flex shrink-0 items-center gap-3">
            <span className="text-sm text-slate-500">v{__APP_VERSION__}</span>
            {/* Only KiraSettle's own staff need the console, so it is an icon rather than a named link. */}
            <a
              href={consoleUrl}
              aria-label="Console"
              title="Console"
              className="grid size-9 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-brand-700"
            >
              <KeyRound className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
