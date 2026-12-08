import { useState } from 'react'
import { CircleCheck } from 'lucide-react'
import { cn } from '../../../utils/cn'
import { CURRENCY, PLANS, YEARLY_SAVING } from '../content'
import { SectionHeading } from './SectionHeading'

type Billing = 'monthly' | 'yearly'

export function Pricing() {
  const [billing, setBilling] = useState<Billing>('monthly')

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="pricing-title" eyebrow="Pricing" title="One price per shop. No surprises.">
          No setup fee and no charge per sale. Change plans whenever your shop grows.
        </SectionHeading>

        <div className="mt-10 flex justify-center" data-reveal>
          <div role="group" aria-label="Billing period" className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 text-sm font-semibold">
            {(['monthly', 'yearly'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={billing === option}
                onClick={() => setBilling(option)}
                className="flex items-center gap-2 rounded-full px-5 py-2 text-slate-700 capitalize transition aria-pressed:bg-slate-900 aria-pressed:text-white"
              >
                {option}
                {option === 'yearly' && <span className="rounded-full bg-accent-400 px-2 py-0.5 text-xs text-slate-900 normal-case">{YEARLY_SAVING}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 grid items-start gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const price = billing === 'monthly' ? plan.monthly : plan.yearly
            const muted = plan.featured ? 'text-slate-300' : 'text-slate-500'

            return (
              <article
                key={plan.name}
                aria-labelledby={`plan-${plan.name}`}
                data-reveal
                className={cn(
                  'relative flex flex-col rounded-3xl p-8',
                  plan.featured
                    ? 'bg-slate-900 text-slate-100 shadow-2xl shadow-slate-900/25 lg:-mt-4 lg:pt-12 lg:pb-12'
                    : 'border border-slate-200 bg-white',
                )}
              >
                {plan.featured && (
                  <span className="absolute -top-3.5 left-8 rounded-full bg-brand-500 px-4 py-1 text-xs font-bold tracking-wider text-white uppercase">
                    Most popular
                  </span>
                )}
                <h3 id={`plan-${plan.name}`} className={cn('font-display text-2xl font-extrabold', plan.featured ? 'text-white' : 'text-slate-900')}>
                  {plan.name}
                </h3>
                <p className={cn('mt-1.5 text-sm', muted)}>{plan.tagline}</p>

                <div className="mt-7 min-h-20">
                  {price === null ? (
                    <>
                      <p className={cn('font-display text-5xl font-extrabold tracking-tight', plan.featured ? 'text-white' : 'text-slate-900')}>Custom</p>
                      <p className={cn('mt-1 text-sm', muted)}>Priced for your group</p>
                    </>
                  ) : (
                    <>
                      <p className={cn('flex items-baseline gap-1.5 font-display font-extrabold tracking-tight', plan.featured ? 'text-white' : 'text-slate-900')}>
                        <span className="text-xl">{CURRENCY}</span>
                        <span className="text-5xl">{price}</span>
                      </p>
                      <p className={cn('mt-1 text-sm', muted)}>
                        {billing === 'monthly' ? 'per shop, per month' : 'per shop, per month, billed yearly'}
                      </p>
                    </>
                  )}
                </div>

                <a
                  href="#get-started"
                  className={cn(
                    'mt-6 rounded-full px-6 py-3 text-center text-sm font-semibold transition',
                    plan.featured ? 'bg-brand-500 text-white hover:bg-brand-400' : 'bg-slate-100 text-slate-900 hover:bg-slate-900 hover:text-white',
                  )}
                >
                  {plan.cta}
                </a>

                <ul className="mt-8 space-y-3.5 text-sm">
                  {plan.includes.map((item) => (
                    <li key={item} className="flex gap-3">
                      <CircleCheck className={cn('size-5 shrink-0', plan.featured ? 'text-accent-400' : 'text-brand-600')} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
