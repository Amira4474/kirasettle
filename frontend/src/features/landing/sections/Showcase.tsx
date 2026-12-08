import { useState } from 'react'
import { cn } from '../../../utils/cn'
import { SCREENS } from '../content'
import { SectionHeading } from './SectionHeading'

/** Real screenshots of the app, one at a time, picked with a row of buttons. */
export function Showcase() {
  const [activeId, setActiveId] = useState(SCREENS[0].id)
  const active = SCREENS.find((screen) => screen.id === activeId) ?? SCREENS[0]

  return (
    <section id="tour" aria-labelledby="tour-title" className="bg-brand-50/60 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="tour-title" eyebrow="Take a tour" title="See it before you sell with it">
          These are real screens from a KiraSettle demo shop.
        </SectionHeading>

        <div className="mt-12 flex flex-wrap justify-center gap-2" role="group" aria-label="Screens" data-reveal>
          {SCREENS.map((screen) => (
            <button
              key={screen.id}
              type="button"
              aria-pressed={screen.id === activeId}
              onClick={() => setActiveId(screen.id)}
              className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 aria-pressed:border-slate-900 aria-pressed:bg-slate-900 aria-pressed:text-white"
            >
              {screen.label}
            </button>
          ))}
        </div>

        <figure className="mt-10" data-reveal>
          <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15">
            {/* A browser window's title bar, drawn in HTML. */}
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-3" aria-hidden="true">
              <span className="size-3 rounded-full bg-red-400" />
              <span className="size-3 rounded-full bg-amber-400" />
              <span className="size-3 rounded-full bg-green-400" />
              <span className="ml-4 rounded-md bg-white px-3 py-1 font-mono text-xs text-slate-500">demo.kirasettle</span>
            </div>
            {SCREENS.map((screen) => (
              <img
                key={screen.id}
                src={screen.image}
                alt={screen.alt}
                width={1440}
                height={900}
                loading="lazy"
                // All images stay in the page so switching is instant; only one is shown.
                className={cn('block h-auto w-full', screen.id !== active.id && 'hidden')}
              />
            ))}
          </div>
          <figcaption className="mx-auto mt-8 max-w-xl text-center">
            <span className="block font-display text-2xl font-bold text-slate-900">{active.title}</span>
            <span className="mt-2 block text-slate-600">{active.body}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
