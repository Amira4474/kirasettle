import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ExternalLink, Pause, Play, Trash2 } from 'lucide-react'
import { PageHeader } from '../../../components/shared/PageHeader'
import { QueryState } from '../../../components/shared/QueryState'
import { useToast } from '../../../components/shared/toast/toastContext'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { formatDateTime } from '../../../lib/format'
import { toApiError } from '../../../lib/http'
import { actorName, describeAction } from '../audit/describeAction'
import { useActivateTenant, useAuditLogQuery, useSuspendTenant, useTenantQuery } from '../queries'
import type { PlatformTenant } from '../types'
import { DeleteTenantDialog } from './DeleteTenantDialog'
import { TenantStatusBadge } from './TenantStatusBadge'

/** One shop: details, lifecycle actions and its audit history. Route: /tenants/:tenantId */
export function TenantDetailPage() {
  // useParams reads the dynamic part of the URL (:tenantId).
  const { tenantId = '' } = useParams()
  const tenantQuery = useTenantQuery(tenantId)

  return (
    <>
      <Link to="/tenants" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="size-4" aria-hidden="true" /> All tenants
      </Link>
      <QueryState isPending={tenantQuery.isPending} error={tenantQuery.error} onRetry={() => tenantQuery.refetch()}>
        {tenantQuery.data && <TenantDetail tenant={tenantQuery.data} />}
      </QueryState>
    </>
  )
}

function TenantDetail({ tenant }: { tenant: PlatformTenant }) {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const suspend = useSuspendTenant()
  const activate = useActivateTenant()
  const auditQuery = useAuditLogQuery(1, tenant.id)
  const [isDeleting, setIsDeleting] = useState(false)

  const onError = (error: unknown) => showToast(toApiError(error).message, 'error')

  return (
    <>
      <PageHeader
        title={tenant.name}
        description={tenant.url}
        actions={
          <>
            {tenant.status === 'active' && (
              <Button
                variant="secondary"
                icon={Pause}
                isLoading={suspend.isPending}
                onClick={() => suspend.mutate(tenant.id, { onSuccess: () => showToast(`${tenant.name} is suspended.`), onError })}
              >
                Suspend
              </Button>
            )}
            {tenant.status === 'suspended' && (
              <Button
                variant="secondary"
                icon={Play}
                isLoading={activate.isPending}
                onClick={() => activate.mutate(tenant.id, { onSuccess: () => showToast(`${tenant.name} is active again.`), onError })}
              >
                Reactivate
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Details">
            <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-3 text-sm">
              <dt className="text-slate-500">Status</dt>
              <dd>
                <TenantStatusBadge status={tenant.status} />
              </dd>
              <dt className="text-slate-500">Address</dt>
              <dd>
                <a href={tenant.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:text-brand-800">
                  {tenant.url} <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </dd>
              <dt className="text-slate-500">Database</dt>
              <dd className="font-mono text-xs text-slate-900">{tenant.database}</dd>
              <dt className="text-slate-500">Created</dt>
              <dd className="text-slate-900">{formatDateTime(tenant.created_at)}</dd>
            </dl>
            {tenant.provisioning_error && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                <p className="font-medium">Setup failed</p>
                <p className="mt-1 break-words font-mono text-xs">{tenant.provisioning_error}</p>
              </div>
            )}
          </Card>

          <Card title="Danger zone" description="Deleting a shop removes its database and all of its data.">
            {tenant.status === 'active' ? (
              <p className="text-sm text-slate-600">Suspend the shop before deleting it.</p>
            ) : (
              <Button variant="danger" icon={Trash2} onClick={() => setIsDeleting(true)}>
                Delete shop
              </Button>
            )}
          </Card>
        </div>

        <Card title="History">
          {auditQuery.data?.data.length ? (
            <ol className="space-y-3 text-sm">
              {auditQuery.data.data.map((entry) => (
                <li key={entry.id}>
                  <p className="font-medium text-slate-900">{describeAction(entry)}</p>
                  <p className="text-xs text-slate-500">
                    {actorName(entry)} · {formatDateTime(entry.created_at)}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">No recorded actions.</p>
          )}
        </Card>
      </div>

      <DeleteTenantDialog
        tenant={tenant}
        open={isDeleting}
        onClose={() => setIsDeleting(false)}
        onDeleted={() => {
          showToast(`${tenant.name} was deleted.`)
          navigate('/tenants', { replace: true })
        }}
      />
    </>
  )
}
