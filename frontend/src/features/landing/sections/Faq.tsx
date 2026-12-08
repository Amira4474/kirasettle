import { Plus } from 'lucide-react'
import { FAQS } from '../content'
import { SectionHeading } from './SectionHeading'

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-slate-50 py-24 sm:py-32">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="faq-title" eyebrow="Questions" title="Before you ask" />

        <div className="mt-12 space-y-3">
          {FAQS.map((faq) => (
            <details key={faq.question} data-reveal className="group rounded-2xl border border-slate-200 bg-white px-6 open:shadow-lg open:shadow-slate-900/5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg font-bold text-slate-900 [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-900 transition group-open:rotate-45 group-open:bg-brand-600 group-open:text-white" aria-hidden="true">
                  <Plus className="size-5" />
                </span>
              </summary>
              <p className="pb-6 text-pretty text-slate-600">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
