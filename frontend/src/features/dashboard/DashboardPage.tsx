import { ChartColumn } from 'lucide-react'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { useCurrentUser } from '../auth/authContext'
import { HealthStatusCard } from '../health/HealthStatusCard'
import { useTenant } from '../tenant/tenantContext'

/** Tenant dashboard ({tenant}.localhost). Sales metrics arrive in Milestone 11. */
export function DashboardPage() {
  const user = useCurrentUser()
  const tenant = useTenant()

  return (
    <>
      <PageHeader title={`Welcome back, ${user.name}`} description={`Today's activity at ${tenant.name}.`} />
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
