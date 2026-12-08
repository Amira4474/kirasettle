import { ArrowRight, Check, TriangleAlert } from 'lucide-react'
import { CURRENCY, HIGHLIGHTS } from '../content'
import type { ShopSignInRole } from '../shopSignIn'

interface HeroProps {
  onSignIn: (role: ShopSignInRole) => void
}

const MOCK_PRODUCTS = [
  { name: 'Teh Tarik 250ml', sku: 'BEV-TEH-250', price: '2.50', tone: 'bg-accent-100' },
  { name: 'Kaya Bun', sku: 'BKR-KAYA-BUN', price: '2.20', tone: 'bg-brand-100' },
  { name: 'Curry Puff', sku: 'BKR-CURRY-PUFF', price: '1.80', tone: 'bg-orange-100' },
  { name: 'Kerepek Pisang', sku: 'SNK-PISANG-150', price: '4.50', tone: 'bg-slate-200' },
]

export function Hero({ onSignIn }: HeroProps) {
  return (
    <section className="relative overflow-hidden">
      {/* Soft background colour, purely decorative. */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-40 -right-32 size-[34rem] rounded-full bg-accent-300/25 blur-3xl" />
        <div className="absolute top-64 -left-40 size-[30rem] rounded-full bg-brand-400/20 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:pt-24 lg:pb-28">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-4 py-1.5 text-sm font-medium text-slate-700">
            <span className="size-2 rounded-full bg-brand-500" aria-hidden="true" />
            Retail POS &amp; inventory for growing shops
          </p>

          <h1 className="mt-6 font-display text-5xl leading-[1.02] font-extrabold tracking-tight text-balance text-slate-900 sm:text-6xl xl:text-7xl">
            Every sale counted.{' '}
            <span className="relative whitespace-nowrap text-brand-600">
              Every item
              <svg viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-accent-400" aria-hidden="true">
                <path d="M2 9C60 2 130 2 298 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>{' '}
            accounted for.
          </h1>

          <p className="mt-7 max-w-xl text-lg text-pretty text-slate-600 sm:text-xl">
            KiraSettle runs your till, keeps your stock honest and shows you how the shop is doing. All from the browser,
            on the devices you already have.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onSignIn('admin')}
              className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-brand-600/30 transition hover:-translate-y-0.5 hover:bg-brand-700"
            >
              Sign in as shop admin
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onSignIn('staff')}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-7 py-3.5 text-base font-semibold text-slate-900 transition hover:border-slate-900"
            >
              Sign in as staff
            </button>
          </div>
          <p className="mt-4 text-sm text-slate-500">You'll need your shop code to sign in.</p>

          <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-slate-200 pt-8">
            <div>
              <dt className="text-sm text-slate-500">Software to install</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-slate-900">None</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">Stock changes logged</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-slate-900">Every one</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">Data per shop</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-slate-900">Its own DB</dd>
            </div>
          </dl>
        </div>

        <HeroMockup />
      </div>

      <Marquee />
    </section>
  )
}

/** A picture of the till, built in HTML so it stays sharp at any size. */
function HeroMockup() {
  return (
    <div className="relative mx-auto w-full max-w-xl lg:max-w-none" aria-hidden="true">
      <div className="rotate-1 rounded-[2rem] bg-slate-900 p-3 shadow-2xl shadow-slate-900/30">
        <div className="overflow-hidden rounded-[1.4rem] bg-slate-50">
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <span className="grid size-6 place-items-center rounded-md bg-brand-600 text-[10px] font-bold text-white">KS</span>
              Demo Mart · Point of Sale
            </div>
            <span className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-800">Open</span>
          </div>

          <div className="grid grid-cols-[1.25fr_1fr]">
            <div className="p-4">
              <div className="flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-400">
                Scan barcode or search…
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {MOCK_PRODUCTS.map((product) => (
                  <div key={product.sku} className="rounded-xl bg-white p-3 shadow-sm">
                    <div className={`${product.tone} h-10 rounded-lg`} />
                    <p className="mt-2 truncate text-xs font-semibold text-slate-900">{product.name}</p>
                    <p className="truncate font-mono text-[10px] text-slate-400">{product.sku}</p>
                    <p className="mt-1 text-xs text-slate-600">
                      {CURRENCY} {product.price}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col border-l border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-900">Cart</p>
                <span className="rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">5 items</span>
              </div>
              <ul className="mt-3 space-y-2.5 text-xs">
                <li className="flex justify-between text-slate-900"><span>2 × Teh Tarik</span><span>5.00</span></li>
                <li className="flex justify-between text-slate-900"><span>1 × Kaya Bun</span><span>2.20</span></li>
                <li className="flex justify-between text-slate-900"><span>1 × Curry Puff</span><span>1.80</span></li>
                <li className="flex justify-between text-slate-900"><span>1 × Kerepek Pisang</span><span>4.50</span></li>
              </ul>
              <div className="mt-auto border-t border-dashed border-slate-300 pt-3">
                <div className="flex justify-between text-sm font-bold text-slate-900">
                  <span>Total</span>
                  <span>{CURRENCY} 13.50</span>
                </div>
                <div className="mt-3 rounded-lg bg-brand-600 py-2 text-center text-xs font-semibold text-white">Pay {CURRENCY} 13.50</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-10 -left-4 w-52 -rotate-6 animate-float rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/10 sm:-left-10">
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className="text-slate-500">LOW STOCK</span>
          <TriangleAlert className="size-4 text-accent-500" />
        </div>
        <p className="mt-2 text-sm font-bold text-slate-900">Hand Sanitiser 100ml</p>
        <p className="mt-1 text-xs text-slate-600">1 left · reorder at 10</p>
        <div className="mt-3 h-1.5 rounded-full bg-slate-200">
          <div className="h-full w-1/12 rounded-full bg-accent-500" />
        </div>
      </div>

      <div className="absolute -top-6 -right-2 flex animate-float-slow items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl shadow-slate-900/10 sm:-right-6">
        <span className="grid size-9 place-items-center rounded-full bg-brand-100 text-brand-700">
          <Check className="size-5" />
        </span>
        <div>
          <p className="text-xs text-slate-500">Sale #1042 paid · change {CURRENCY} 6.50</p>
          <p className="text-sm font-bold text-slate-900">{CURRENCY} 13.50 cash</p>
        </div>
      </div>
    </div>
  )
}

/** The list is rendered twice so the scrolling strip loops seamlessly. */
function Marquee() {
  return (
    <div className="relative overflow-hidden border-y border-slate-900 bg-slate-900 py-4 text-slate-100">
      <div className="flex w-max animate-marquee gap-10 pr-10 font-display text-lg font-semibold">
        {[false, true].map((duplicate) =>
          HIGHLIGHTS.map((item) => (
            <span key={`${duplicate}-${item}`} className="flex items-center gap-10" aria-hidden={duplicate || undefined}>
              {item}
              <span className="text-accent-400" aria-hidden="true">
                ✦
              </span>
            </span>
          )),
        )}
      </div>
    </div>
  )
}
