import { lazy, Suspense } from 'react'
import type { ColumnChartProps } from './ColumnChartImpl'

export type { ColumnDatum } from './ColumnChartImpl'

/*
 * Code splitting: Recharts is large (about 40% of the JS). React.lazy loads
 * the plot's code as a separate file the first time a chart is shown, so the
 * login page and the till never download it.
 *
 * lazy() needs a module with a default export, hence ColumnChartImpl.
 */
const ColumnChartImpl = lazy(() => import('./ColumnChartImpl'))

interface Props extends ColumnChartProps {
  /** Column headers for the table view. */
  columns: [string, string]
}

/** Column chart + table view. Only the plot waits for the chart library. */
export function ColumnChart({ columns, ...props }: Props) {
  return (
    <div>
      {/* Suspense shows the fallback while the plot's code loads: same height, so nothing jumps. */}
      <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-slate-50" aria-hidden="true" />}>
        <ColumnChartImpl {...props} />
      </Suspense>

      {/* The table view: every value is readable without hovering, and without the chart library. */}
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-700">Show as table</summary>
        <table className="mt-2 w-full text-sm" aria-label={props.title}>
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th className="py-1 font-medium">{columns[0]}</th>
              <th className="py-1 text-right font-medium">{columns[1]}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {props.data.map((datum) => (
              <tr key={datum.label}>
                <td className="py-1 text-slate-700">{datum.label}</td>
                <td className="py-1 text-right tabular-nums text-slate-900">{datum.display}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
