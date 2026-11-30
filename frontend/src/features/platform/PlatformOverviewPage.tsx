import { Building2 } from 'lucide-react'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { HealthStatusCard } from '../health/HealthStatusCard'

/** Landing page of the platform console (admin.localhost). Filled in by Milestone 5. */
export function PlatformOverviewPage() {
  return (
    <>
      <PageHeader title="Platform overview" description="Tenants, provisioning and system health." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EmptyState
            icon={Building2}
            title="No tenant data yet"
            description="Tenant counts and recent sign-ups appear here once tenant management is built (Milestone 5)."
          />
        </div>
        <HealthStatusCard />
      </div>
    </>
  )
}
