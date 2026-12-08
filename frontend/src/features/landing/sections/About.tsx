import { Store, Users } from 'lucide-react'
import { ABOUT_CARDS } from '../content'

export function About() {
  const [browser, privacy] = ABOUT_CARDS

  return (
    <section id="about" aria-labelledby="about-title" className="py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div data-reveal>
          <p className="text-sm font-semibold tracking-[0.18em] text-brand-700 uppercase">About KiraSettle</p>
          <h2 id="about-title" className="mt-3 font-display text-3xl font-extrabold tracking-tight text-balance text-slate-900 sm:text-5xl">
            <span className="text-brand-600">Kira</span> means count. <span className="text-brand-600">Settle</span> means done.
          </h2>
          <div className="mt-6 space-y-5 text-lg text-pretty text-slate-600">
            <p>
              KiraSettle is a point of sale and inventory system for retail shops: mini markets, convenience stores,
              kedai runcit and everything in between.
            </p>
            <p>
              It is built around one idea: the numbers must add up. Stock on the shelf, cash in the drawer and the totals
              in your reports all come from the same records, so they always agree.
            </p>
          </div>
        </div>

        <ul className="grid gap-5 sm:grid-cols-2" data-reveal>
          <li className="rounded-3xl bg-brand-600 p-7 text-white sm:translate-y-6">
            <Store className="size-8" aria-hidden="true" />
            <h3 className="mt-5 font-display text-xl font-bold">Two ways in</h3>
            <p className="mt-2 text-white/90">A back office for shop admins and a fast till for staff on shift, each showing only what that role needs.</p>
          </li>
          <li className="rounded-3xl bg-accent-400 p-7 text-slate-900">
            <browser.icon className="size-8" aria-hidden="true" />
            <h3 className="mt-5 font-display text-xl font-bold">{browser.title}</h3>
            <p className="mt-2 text-slate-800">{browser.body}</p>
          </li>
          <li className="rounded-3xl bg-slate-900 p-7 text-slate-100 sm:translate-y-6">
            <privacy.icon className="size-8" aria-hidden="true" />
            <h3 className="mt-5 font-display text-xl font-bold text-white">{privacy.title}</h3>
            <p className="mt-2 text-slate-300">{privacy.body}</p>
          </li>
          <li className="rounded-3xl border border-slate-200 bg-white p-7 text-slate-900">
            <Users className="size-8 text-brand-600" aria-hidden="true" />
            <h3 className="mt-5 font-display text-xl font-bold">Set up for you</h3>
            <p className="mt-2 text-slate-600">We create your shop and its first admin. You add your products and team.</p>
          </li>
        </ul>
      </div>
    </section>
  )
}
