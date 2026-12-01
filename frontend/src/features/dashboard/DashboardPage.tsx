import { Link } from 'react-router'
import { AlertTriangle, ArrowRight } from 'lucide-react'
import { ColumnChart } from '../../components/charts/ColumnChart'
import { StatTile } from '../../components/charts/StatTile'
import { PageHeader } from '../../components/shared/PageHeader'
import { QueryState } from '../../components/shared/QueryState'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { compactNumber, shortDayLabel } from '../../lib/dates'
import { formatDateTime } from '../../lib/format'
import { useCurrentUser } from '../auth/authContext'
import { useTenant } from '../tenant/tenantContext'
import { useFormatMoney } from '../tenant/useFormatMoney'
import { useDashboardQuery } from './queries'

/** Shop dashboard: today's figures, the last 7 days, stock alerts and recent sales. */
export function DashboardPage() {
  const user = useCurrentUser()
  const tenant = useTenant()
  const formatMoney = useFormatMoney()
  const dashboardQuery = useDashboardQuery()
  const summary = dashboardQuery.data
  const own = summary?.scope === 'own'

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user.name}`}
        description={own ? `Your sales at ${tenant.name}.` : `Today's activity at ${tenant.name}.`}
        actions={
          <Link to="/pos" className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white shadow-sm hover:bg-brand-700">
            Open point of sale <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      <QueryState isPending={dashboardQuery.isPending} error={dashboardQuery.error} onRetry={() => dashboardQuery.refetch()}>
        {summary && (
          <div className="space-y-6">
            {/* KPI row: headline numbers are stat tiles, not a chart. */}
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile label={own ? 'Your sales today' : 'Sales today'} value={formatMoney(summary.today.revenue)} />
              <StatTile label="Transactions" value={String(summary.today.transactions)} detail={`${summary.today.items_sold} items sold`} />
              <StatTile label="Average sale" value={formatMoney(summary.today.average_sale)} />
              <StatTile label="Low stock" value={String(summary.low_stock.count)} detail={summary.low_stock.count === 1 ? 'product' : 'products'} />
            </dl>

            <div className="grid gap-6 lg:grid-cols-3">
              <Card title={own ? 'Your revenue, last 7 days' : 'Revenue, last 7 days'} className="lg:col-span-2">
                <ColumnChart
                  title={own ? 'Your revenue per day, last 7 days' : 'Revenue per day, last 7 days'}
                  columns={['Day', 'Revenue']}
                  formatTick={compactNumber}
                  isRefreshing={dashboardQuery.isFetching && !dashboardQuery.isPending}
                  data={summary.last_7_days.map((day) => ({
                    label: shortDayLabel(day.date),
                    value: Number(day.revenue), // bar height only; see ColumnChart
                    display: formatMoney(day.revenue),
                    detail: `${day.transactions} ${day.transactions === 1 ? 'sale' : 'sales'}`,
                  }))}
                />
              </Card>

              <Card
                title="Low stock"
                actions={<Link to="/inventory?low_stock=1" className="text-sm font-medium text-brand-700 hover:text-brand-800">View all</Link>}
              >
                {summary.low_stock.products.length === 0 ? (
                  <p className="text-sm text-slate-500">Everything is above its reorder level.</p>
                ) : (
                  <ul className="space-y-3 text-sm">
                    {summary.low_stock.products.map((product) => (
                      <li key={product.id} className="flex items-center justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-slate-900">{product.name}</span>
                          <span className="font-mono text-xs text-slate-500">{product.sku}</span>
                        </span>
                        {/* Status: icon + words, never colour alone. */}
                        <Badge tone={product.stock_quantity === 0 ? 'danger' : 'warning'}>
                          <AlertTriangle className="mr-1 size-3" aria-hidden="true" />
                          {product.stock_quantity === 0 ? 'Out of stock' : `${product.stock_quantity} left`}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            <Card title={own ? 'Your recent sales' : 'Recent sales'} actions={<Link to="/sales" className="text-sm font-medium text-brand-700 hover:text-brand-800">All sales</Link>}>
              {summary.recent_sales.length === 0 ? (
                <p className="text-sm text-slate-500">No sales yet. Sales from the point of sale appear here.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {summary.recent_sales.map((sale) => (
                    <li key={sale.id} className="flex items-center justify-between gap-3 py-2">
                      <Link to={`/sales/${sale.id}`} className="font-mono font-medium text-brand-700 hover:text-brand-800">{sale.receipt_no}</Link>
                      <span className="hidden text-slate-500 sm:block">{formatDateTime(sale.created_at)}</span>
                      <span className="font-medium tabular-nums text-slate-900">{formatMoney(sale.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </QueryState>
    </>
  )
}
