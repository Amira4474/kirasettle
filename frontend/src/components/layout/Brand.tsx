interface BrandProps {
  /** Small line under the name, e.g. "Platform Console" or the shop's name. */
  subtitle?: string
}

export function Brand({ subtitle }: BrandProps) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="flex size-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white"
        aria-hidden="true"
      >
        KS
      </div>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-slate-900">KiraSettle</p>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
    </div>
  )
}
