import type { ReactNode } from 'react'
import { cn } from '../../../utils/cn'

interface SectionHeadingProps {
  id: string
  eyebrow: string
  title: string
  children?: ReactNode
  dark?: boolean
}

/** The small label, big title and intro paragraph that open each section. */
export function SectionHeading({ id, eyebrow, title, children, dark = false }: SectionHeadingProps) {
  return (
    <div className="mx-auto max-w-2xl text-center" data-reveal>
      <p className={cn('text-sm font-semibold tracking-[0.18em] uppercase', dark ? 'text-accent-400' : 'text-brand-700')}>
        {eyebrow}
      </p>
      <h2
        id={id}
        className={cn(
          'mt-3 font-display text-3xl font-extrabold tracking-tight text-balance sm:text-5xl',
          dark ? 'text-white' : 'text-slate-900',
        )}
      >
        {title}
      </h2>
      {children && <p className={cn('mt-5 text-lg text-pretty', dark ? 'text-slate-300' : 'text-slate-600')}>{children}</p>}
    </div>
  )
}
