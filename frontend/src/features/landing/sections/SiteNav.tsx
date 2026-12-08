import { useRef } from 'react'
import { Menu, X } from 'lucide-react'
import type { ShopSignInRole } from '../shopSignIn'
import { Logo } from './Logo'

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#tour', label: 'Tour' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
]

interface SiteNavProps {
  onSignIn: (role: ShopSignInRole) => void
}

export function SiteNav({ onSignIn }: SiteNavProps) {
  // The mobile menu is a native <details>: open/close works without React state.
  const menuRef = useRef<HTMLDetailsElement>(null)
  const closeMenu = () => menuRef.current?.removeAttribute('open')

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-8 text-sm font-medium text-slate-600 lg:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="transition hover:text-brand-700">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={() => onSignIn('staff')}
            className="rounded-full px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
          >
            Staff sign in
          </button>
          <button
            type="button"
            onClick={() => onSignIn('admin')}
            className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Shop admin sign in
          </button>
        </div>

        <details ref={menuRef} className="group relative lg:hidden">
          <summary className="grid size-10 cursor-pointer list-none place-items-center rounded-full text-slate-900 transition hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
            <span className="sr-only">Menu</span>
            <Menu className="size-6 group-open:hidden" aria-hidden="true" />
            <X className="hidden size-6 group-open:block" aria-hidden="true" />
          </summary>
          <div className="absolute top-12 right-0 w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10">
            <nav aria-label="Mobile" className="flex flex-col text-sm font-medium text-slate-800">
              {NAV_LINKS.map((link) => (
                <a key={link.href} href={link.href} onClick={closeMenu} className="rounded-lg px-3 py-2.5 hover:bg-slate-50">
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  closeMenu()
                  onSignIn('staff')
                }}
                className="mt-2 rounded-full border border-slate-300 px-4 py-2.5 font-semibold text-slate-900"
              >
                Staff sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  closeMenu()
                  onSignIn('admin')
                }}
                className="mt-2 rounded-full bg-slate-900 px-4 py-2.5 font-semibold text-white"
              >
                Shop admin sign in
              </button>
            </nav>
          </div>
        </details>
      </div>
    </header>
  )
}
