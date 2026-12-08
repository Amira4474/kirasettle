import { Star } from 'lucide-react'
import { cn } from '../../../utils/cn'
import { TESTIMONIALS, TESTIMONIALS_ARE_SAMPLES } from '../content'
import { SectionHeading } from './SectionHeading'

const TONES = ['bg-accent-100', 'bg-brand-100', 'bg-orange-100']

export function Testimonials() {
  return (
    <section id="stories" aria-labelledby="stories-title" className="bg-slate-50 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="stories-title" eyebrow="Stories" title="Made for the people behind the counter" />

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {TESTIMONIALS.map((testimonial, index) => (
            <figure
              key={testimonial.quote}
              data-reveal
              className={cn('flex flex-col rounded-3xl border border-slate-200 bg-white p-8', index === 1 && 'lg:translate-y-8')}
            >
              <div className="flex gap-1 text-accent-400" aria-hidden="true">
                {Array.from({ length: 5 }, (_, star) => (
                  <Star key={star} className="size-5 fill-current" />
                ))}
              </div>
              <blockquote className="mt-5 grow font-display text-xl leading-snug font-semibold text-pretty text-slate-900">
                “{testimonial.quote}”
              </blockquote>
              <figcaption className="mt-8 flex items-center gap-4">
                <span className={cn('grid size-12 place-items-center rounded-full font-display text-lg font-bold text-slate-900', TONES[index % TONES.length])} aria-hidden="true">
                  {testimonial.name.charAt(0)}
                </span>
                <span>
                  <span className="block font-semibold text-slate-900">{testimonial.name}</span>
                  <span className="block text-sm text-slate-500">{testimonial.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>

        {TESTIMONIALS_ARE_SAMPLES && (
          <p className="mt-16 text-center text-sm text-slate-500">Illustrative quotes. Real customer stories will replace these at launch.</p>
        )}
      </div>
    </section>
  )
}
