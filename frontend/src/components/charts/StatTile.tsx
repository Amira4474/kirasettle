interface StatTileProps {
  /** Sentence case, no trailing colon: "Sales today". */
  label: string
  value: string
  /** Small line under the value, e.g. "3 items sold". */
  detail?: string
}

/** A headline number. Proportional digits (no tabular-nums): it stands alone, not in a column. */
export function StatTile({ label, value, detail }: StatTileProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{value}</dd>
      {detail && <dd className="mt-1 text-xs text-slate-500">{detail}</dd>}
    </div>
  )
}
