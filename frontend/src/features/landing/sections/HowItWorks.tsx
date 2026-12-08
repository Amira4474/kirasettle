import { ChevronRight } from 'lucide-react'
import { DETAILS, FLOW } from '../content'
import { SectionHeading } from './SectionHeading'

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="bg-slate-900 py-24 text-slate-100 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="how-title" eyebrow="How it works" title="Follow one item through the shop" dark>
          Every product takes the same path, whoever rings it up. That is what keeps the shelf, the till and your reports
          in agreement.
        </SectionHeading>

        <ol className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {FLOW.map((step, index) => (
            <li key={step.title} className="relative rounded-2xl border border-white/10 bg-white/5 p-5" data-reveal>
              <span className="font-display text-sm font-bold text-accent-400">{String(index + 1).padStart(2, '0')}</span>
              <h3 className="mt-3 font-display text-lg font-bold text-white">{step.title}</h3>
              <p className="mt-1.5 text-sm text-slate-300">{step.body}</p>
              {index < FLOW.length - 1 && (
                <span
                  className="absolute top-1/2 -right-3.5 z-10 hidden size-6 -translate-y-1/2 place-items-center rounded-full bg-brand-500 text-white lg:grid"
                  aria-hidden="true"
                >
                  <ChevronRight className="size-4" />
                </span>
              )}
            </li>
          ))}
        </ol>

        <h3 className="sr-only">Built to be correct</h3>
        <ul className="mt-20 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {DETAILS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-5" data-reveal>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-accent-400">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h4 className="font-display text-xl font-bold text-white">{title}</h4>
                <p className="mt-2 text-pretty text-slate-300">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
