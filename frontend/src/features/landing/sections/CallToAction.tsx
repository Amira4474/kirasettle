import type { ShopSignInRole } from '../shopSignIn'

interface CallToActionProps {
  onSignIn: (role: ShopSignInRole) => void
}

export function CallToAction({ onSignIn }: CallToActionProps) {
  return (
    <section id="get-started" aria-labelledby="cta-title" className="px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] bg-brand-700 px-6 py-16 text-center text-white sm:px-16 sm:py-20" data-reveal>
        <div className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-accent-400/40 blur-2xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full bg-brand-900 blur-2xl" aria-hidden="true" />

        <div className="relative">
          <h2 id="cta-title" className="font-display text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
            Ready when you open the shutters
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-pretty text-white/90">
            Already on KiraSettle? Sign in with your shop code. New shops are set up by the KiraSettle team, who send you
            your code.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() => onSignIn('admin')}
              className="rounded-full bg-white px-8 py-3.5 text-base font-semibold text-slate-900 transition hover:-translate-y-0.5 hover:bg-slate-100"
            >
              Shop admin sign in
            </button>
            <button
              type="button"
              onClick={() => onSignIn('staff')}
              className="rounded-full border border-white/60 px-8 py-3.5 text-base font-semibold text-white transition hover:bg-white/10"
            >
              Staff sign in
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
