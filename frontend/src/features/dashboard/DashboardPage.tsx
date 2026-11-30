import { ChartColumn } from 'lucide-react'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { HealthStatusCard } from '../health/HealthStatusCard'

/** Tenant dashboard ({tenant}.localhost). Sales metrics arrive in Milestone 11. */
export function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Today's activity at a glance." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EmptyState
            icon={ChartColumn}
            title="No sales data yet"
            description="Sales totals, transactions and low-stock alerts appear here once the POS is built."
          />
        </div>
        <HealthStatusCard />
      </div>
    </>
  )
}
