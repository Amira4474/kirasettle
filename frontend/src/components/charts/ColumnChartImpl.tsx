import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { chartTheme } from './chartTheme'

export interface ColumnDatum {
  /** Axis label, e.g. "Mon 1". */
  label: string
  /** Plotted value. Charts need numbers; see the note on money below. */
  value: number
  /** The exact value as people should read it, e.g. "RM 12.40" (tooltip and table). */
  display: string
  /** Extra tooltip line, e.g. "3 sales". */
  detail?: string
}

export interface ColumnChartProps {
  data: ColumnDatum[]
  /** Describes the chart for screen readers and names the table view. */
  title: string
  /** Formats axis ticks compactly, e.g. 12000 → "12K". */
  formatTick: (value: number) => string
  /** Keep the previous render visible (dimmed) while new data loads. */
  isRefreshing?: boolean
}

/**
 * The SVG plot of a single-series column chart (Recharts). Loaded lazily by
 * ColumnChart, which also renders the table view.
 *
 * Money note: the API sends exact decimal strings. Converting them to Number
 * here is only for drawing bar heights (a pixel or two either way is fine);
 * every amount a person READS comes from `display`, formatted from the string.
 */
export default function ColumnChartImpl({ data, title, formatTick, isRefreshing = false }: ColumnChartProps) {
  return (
    <div className={isRefreshing ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      <div className="h-64" role="img" aria-label={`${title}. The table below lists every value.`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            {/* Recessive hairline grid: solid, horizontal only. */}
            <CartesianGrid vertical={false} stroke={chartTheme.grid} strokeWidth={1} />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: chartTheme.grid }} tick={{ fill: chartTheme.axisText, fontSize: 12 }} />
            <YAxis tickFormatter={formatTick} tickLine={false} axisLine={false} width={48} tick={{ fill: chartTheme.axisText, fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }} // a soft band marks the hovered day
              content={({ active, payload }) => {
                const datum = payload?.[0]?.payload as ColumnDatum | undefined
                if (!active || !datum) return null
                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-lg">
                    {/* Value first and strongest; the label is secondary. */}
                    <p className="font-semibold text-slate-900">{datum.display}</p>
                    <p className="text-xs text-slate-500">
                      {datum.label}
                      {datum.detail && ` · ${datum.detail}`}
                    </p>
                  </div>
                )
              }}
            />
            {/* <= 24px columns, 4px rounded data end, square at the baseline. */}
            <Bar dataKey="value" fill={chartTheme.series} maxBarSize={24} radius={[4, 4, 0, 0]} activeBar={{ fill: chartTheme.seriesHover }} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>

    </div>
  )
}
