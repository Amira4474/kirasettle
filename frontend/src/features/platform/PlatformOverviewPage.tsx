import { Link } from 'react-router'
import { PageHeader } from '../../components/shared/PageHeader'
import { QueryState } from '../../components/shared/QueryState'
import { Card } from '../../components/ui/Card'
import { formatDateTime } from '../../lib/format'
import { useCurrentUser } from '../auth/authContext'
import { HealthStatusCard } from '../health/HealthStatusCard'
import { actorName, describeAction } from './audit/describeAction'
import { useOverviewQuery } from './queries'
import { TenantStatusBadge } from './tenants/TenantStatusBadge'

const statCards = [
  { key: 'total', label: 'All shops' },
  { key: 'active', label: 'Active' },
  { key: 'suspended', label: 'Suspended' },
  { key: 'failed', label: 'Failed setup' },
] as const

/** Home page of the platform console (admin.localhost). */
export function PlatformOverviewPage() {
  const user = useCurrentUser()
  const overviewQuery = useOverviewQuery()

  return (
    <>
      <PageHeader title="Platform overview" description={`Signed in as ${user.name}.`} />
      <QueryState isPending={overviewQuery.isPending} error={overviewQuery.error} onRetry={() => overviewQuery.refetch()}>
        {overviewQuery.data && (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {statCards.map(({ key, label }) => (
                <div key={key} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <dt className="text-sm text-slate-500">{label}</dt>
                  <dd className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">{overviewQuery.data.tenants[key]}</dd>
                </div>
              ))}
            </dl>

            <div className="grid gap-6 lg:grid-cols-3">
              <Card title="Newest shops" actions={<Link to="/tenants" className="text-sm font-medium text-brand-700">View all</Link>}>
                <ul className="space-y-3">
                  {overviewQuery.data.recent_tenants.map((tenant) => (
                    <li key={tenant.id} className="flex items-center justify-between gap-3 text-sm">
                      <Link to={`/tenants/${tenant.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                        {tenant.name}
                      </Link>
                      <TenantStatusBadge status={tenant.status} />
                    </li>
                  ))}
                  {overviewQuery.data.recent_tenants.length === 0 && <li className="text-sm text-slate-500">No shops yet.</li>}
                </ul>
              </Card>

              <Card title="Recent activity" actions={<Link to="/audit-log" className="text-sm font-medium text-brand-700">Audit log</Link>}>
                <ul className="space-y-3 text-sm">
                  {overviewQuery.data.recent_activity.map((entry) => (
                    <li key={entry.id}>
                      <p className="text-slate-900">
                        {describeAction(entry)}
                        {entry.tenant_id && <span className="font-mono text-xs text-slate-500"> {entry.tenant_id}</span>}
                      </p>
                      <p className="text-xs text-slate-500">
                        {actorName(entry)} · {formatDateTime(entry.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              </Card>

              <HealthStatusCard />
            </div>
          </div>
        )}
      </QueryState>
    </>
  )
}
