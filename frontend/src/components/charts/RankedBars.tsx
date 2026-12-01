export interface RankedDatum {
  key: string | number
  name: string
  /** Bar length; only relative size matters. */
  value: number
  /** Exact value as text, e.g. "RM 12.40". */
  display: string
  detail?: string
}

/**
 * Ranked horizontal bars, largest first: comparing parts with each other
 * (revenue per product). Plain HTML: each row carries its own name and value,
 * so nothing depends on hovering or on colour.
 */
export function RankedBars({ data, title }: { data: RankedDatum[]; title: string }) {
  const max = Math.max(...data.map((d) => d.value), 0)

  return (
    <ol aria-label={title} className="space-y-3">
      {data.map((datum) => (
        <li key={datum.key} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-slate-700" title={datum.name}>
            {datum.name}
          </span>
          <span className="h-3 rounded-r bg-slate-100" aria-hidden="true">
            <span className="block h-3 rounded-r bg-brand-600" style={{ width: max > 0 ? `${(datum.value / max) * 100}%` : '0%' }} />
          </span>
          <span className="text-right tabular-nums text-slate-900">
            {datum.display}
            {datum.detail && <span className="ml-1 text-xs text-slate-500">{datum.detail}</span>}
          </span>
        </li>
      ))}
    </ol>
  )
}
