import { cn } from '../../../utils/cn'
import { FEATURES } from '../content'
import { SectionHeading } from './SectionHeading'

const TONES = ['bg-brand-100 text-brand-700', 'bg-accent-100 text-amber-700', 'bg-orange-100 text-orange-700']

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="features-title" eyebrow="Features" title="Everything between the shelf and the receipt">
          One system for the till, the stockroom and the back office, so nothing gets written down twice and nothing
          goes missing.
        </SectionHeading>

        <ul className="mt-16 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }, index) => (
            <li
              key={title}
              data-reveal
              // The first card is wide: with 8 cards that fills exactly three rows of three.
              className={cn(
                'group flex flex-col rounded-3xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5',
                index === 0 && 'lg:col-span-2',
              )}
            >
              <span className={cn('grid size-12 place-items-center rounded-2xl transition group-hover:scale-110', TONES[index % TONES.length])}>
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-6 font-display text-xl font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-pretty text-slate-600">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
