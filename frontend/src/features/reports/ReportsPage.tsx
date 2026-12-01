import { Download } from 'lucide-react'
import { ColumnChart } from '../../components/charts/ColumnChart'
import { RankedBars } from '../../components/charts/RankedBars'
import { StatTile } from '../../components/charts/StatTile'
import { PageHeader } from '../../components/shared/PageHeader'
import { QueryState } from '../../components/shared/QueryState'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Table, Td, Th } from '../../components/ui/Table'
import { useListParams } from '../../hooks/useListParams'
import { addDays, compactNumber, shortDayLabel, todayIn } from '../../lib/dates'
import { cn } from '../../utils/cn'
import { useTenant } from '../tenant/tenantContext'
import { useFormatMoney } from '../tenant/useFormatMoney'
import { exportUrl, useSalesReportQuery } from './queries'
import type { ReportGrouping, SalesReport } from './types'

const groupings: Array<{ value: ReportGrouping; label: string }> = [
  { value: 'day', label: 'By day' },
  { value: 'product', label: 'By product' },
  { value: 'category', label: 'By category' },
]

const isGrouping = (value: string): value is ReportGrouping => groupings.some((g) => g.value === value)

/** /reports (admins): one row of filters above everything they scope. */
export function ReportsPage() {
  const { timezone } = useTenant()
  const formatMoney = useFormatMoney()
  const list = useListParams()
  const today = todayIn(timezone)
  const from = list.getFilter('from') || addDays(today, -29)
  const to = list.getFilter('to') || today
  const groupParam = list.getFilter('group')
  const params = { from, to, groupBy: isGrouping(groupParam) ? groupParam : 'day' } as const
  const reportQuery = useSalesReportQuery(params)

  const presets = [
    { label: 'Today', from: today, to: today },
    { label: 'Last 7 days', from: addDays(today, -6), to: today },
    { label: 'Last 30 days', from: addDays(today, -29), to: today },
    { label: 'This month', from: `${today.slice(0, 8)}01`, to: today },
  ]

  function setRange(nextFrom: string, nextTo: string) {
    list.setFilters({ from: nextFrom, to: nextTo }) // one URL update for both ends
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Completed sales only; voided sales are excluded. Dates follow the shop's timezone."
        actions={
          <a href={exportUrl(params)} download className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
            <Download className="size-4" aria-hidden="true" /> Export CSV
          </a>
        }
      />

      {/* Filters: one row above the content they scope. Date range first, presets before custom. */}
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div role="group" aria-label="Date presets" className="flex flex-wrap gap-2">
          {presets.map((preset) => {
            const selected = preset.from === from && preset.to === to
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={selected}
                onClick={() => setRange(preset.from, preset.to)}
                className={cn('h-10 rounded-lg border px-3 text-sm font-medium', selected ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-600 hover:bg-slate-50')}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
        <Input label="From" type="date" value={from} max={to} onChange={(e) => e.target.value && list.setFilter('from', e.target.value)} />
        <Input label="To" type="date" value={to} min={from} onChange={(e) => e.target.value && list.setFilter('to', e.target.value)} />
        <div role="tablist" aria-label="Group by" className="flex rounded-lg border border-slate-300 p-0.5">
          {groupings.map((grouping) => (
            <button
              key={grouping.value}
              type="button"
              role="tab"
              aria-selected={params.groupBy === grouping.value}
              onClick={() => list.setFilter('group', grouping.value === 'day' ? '' : grouping.value)}
              className={cn('h-9 rounded-md px-3 text-sm font-medium', params.groupBy === grouping.value ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-50')}
            >
              {grouping.label}
            </button>
          ))}
        </div>
      </div>

      <QueryState isPending={reportQuery.isPending} error={reportQuery.error} onRetry={() => reportQuery.refetch()}>
        {reportQuery.data && (
          <div className={cn('space-y-6 transition-opacity', reportQuery.isPlaceholderData && 'opacity-60')}>
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile
                label="Revenue"
                value={formatMoney(reportQuery.data.meta.totals.revenue)}
                detail={
                  reportQuery.data.meta.totals.discounts !== '0.00'
                    ? `${formatMoney(reportQuery.data.meta.totals.gross_sales)} sales − ${formatMoney(reportQuery.data.meta.totals.discounts)} discounts`
                    : undefined
                }
              />
              <StatTile label="Transactions" value={String(reportQuery.data.meta.totals.transactions)} />
              <StatTile label="Items sold" value={String(reportQuery.data.meta.totals.items_sold)} />
              <StatTile label="Average sale" value={formatMoney(reportQuery.data.meta.totals.average_sale)} />
            </dl>
            <ReportBody report={reportQuery.data} formatMoney={formatMoney} />
          </div>
        )}
      </QueryState>
    </>
  )
}

type DayReport = Extract<SalesReport, { meta: { group_by: 'day' } }>

/**
 * TypeScript narrows a union by a TOP-LEVEL property, but not through a
 * nested one like report.meta.group_by. A type predicate does it explicitly.
 */
function isDayReport(report: SalesReport): report is DayReport {
  return report.meta.group_by === 'day'
}

function ReportBody({ report, formatMoney }: { report: SalesReport; formatMoney: (amount: string) => string }) {
  if (isDayReport(report)) {
    const days = report.data // DayTotals[]: narrowed by the predicate
    return (
      <Card title="Revenue per day">
        <ColumnChart
          title={`Revenue per day, ${report.meta.from} to ${report.meta.to}`}
          columns={['Day', 'Revenue']}
          formatTick={compactNumber}
          data={days.map((day) => ({
            label: days.length > 14 ? day.date.slice(5) : shortDayLabel(day.date),
            value: Number(day.revenue), // bar height only
            display: formatMoney(day.revenue),
            detail: `${day.transactions} sales, ${day.items_sold} items`,
          }))}
        />
      </Card>
    )
  }

  const rows = report.data.map((row) => ({
    key: 'product_id' in row ? row.product_id : row.category_id,
    name: row.name,
    sku: 'sku' in row ? row.sku : null,
    quantity: row.quantity,
    revenue: row.revenue,
  }))
  const noun = report.meta.group_by === 'product' ? 'product' : 'category'

  if (rows.length === 0) {
    return <p className="text-sm text-slate-500">No sales in this period.</p>
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title={`Top ${Math.min(rows.length, 10)} by sales`} description="Before sale discounts, which apply to whole sales.">
        <RankedBars
          title={`Revenue per ${noun}`}
          data={rows.slice(0, 10).map((row) => ({ key: row.key, name: row.name, value: Number(row.revenue), display: formatMoney(row.revenue) }))}
        />
      </Card>
      <Table label={`Revenue per ${noun}`}>
        <thead>
          <tr>
            <Th>{noun === 'product' ? 'Product' : 'Category'}</Th>
            <Th className="text-right">Quantity</Th>
            <Th className="text-right">Sales before discounts</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.key}>
              <Td>
                <span className="font-medium text-slate-900">{row.name}</span>
                {row.sku && <span className="block font-mono text-xs text-slate-500">{row.sku}</span>}
              </Td>
              <Td className="text-right tabular-nums">{row.quantity}</Td>
              <Td className="text-right tabular-nums text-slate-900">{formatMoney(row.revenue)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  )
}
