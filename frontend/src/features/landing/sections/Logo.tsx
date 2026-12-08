import { cn } from '../../../utils/cn'

/** The website's wordmark: links to the top of the page. */
export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <a href="#top" className={cn('inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight', className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-sm font-bold text-white shadow-sm shadow-brand-700/40" aria-hidden="true">
        KS
      </span>
      <span className={inverted ? 'text-white' : 'text-slate-900'}>
        Kira<span className={inverted ? 'text-brand-300' : 'text-brand-600'}>Settle</span>
      </span>
    </a>
  )
}
