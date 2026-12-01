import { useState } from 'react'
import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { EmptyState } from '../../../components/shared/EmptyState'
import { PageHeader } from '../../../components/shared/PageHeader'
import { Pagination } from '../../../components/shared/Pagination'
import { QueryState } from '../../../components/shared/QueryState'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { Table, Td, Th } from '../../../components/ui/Table'
import { useListParams } from '../../../hooks/useListParams'
import { formatDateTime } from '../../../lib/format'
import { useTenantsQuery } from '../queries'
import { CreateTenantDialog } from './CreateTenantDialog'
import { isTenantStatus, tenantStatusOptions } from './tenantStatus'
import { TenantStatusBadge } from './TenantStatusBadge'

/** Tenant list: search, status filter and page live in the URL (see useListParams). */
export function TenantsPage() {
  const list = useListParams()
  const statusParam = list.getFilter('status')
  // isTenantStatus is a type predicate: an unknown ?status= in the URL becomes '' (all).
  const status = isTenantStatus(statusParam) ? statusParam : ''
  const [isCreating, setIsCreating] = useState(false)

  const tenantsQuery = useTenantsQuery({ search: list.debouncedSearch, status, page: list.page })

  return (
    <>
      <PageHeader
        title="Tenants"
        description="Every shop on the platform."
        actions={
          <Button icon={Plus} onClick={() => setIsCreating(true)}>
            New shop
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Input
          label="Search"
          type="search"
          placeholder="Name or address"
          value={list.search}
          onChange={(event) => list.setSearch(event.target.value)}
          className="flex-1"
        />
        <Select
          label="Status"
          options={tenantStatusOptions}
          value={status}
          onChange={(event) => list.setFilter('status', event.target.value)}
          className="sm:w-48"
        />
      </div>

      <QueryState isPending={tenantsQuery.isPending} error={tenantsQuery.error} onRetry={() => tenantsQuery.refetch()}>
        {tenantsQuery.data && tenantsQuery.data.data.length === 0 ? (
          <EmptyState
            title={list.search || status ? 'No shops match these filters' : 'No shops yet'}
            description="Create the first shop to get started."
          />
        ) : (
          tenantsQuery.data && (
            <>
              <Table label="Tenants">
                <thead>
                  <tr>
                    <Th>Shop</Th>
                    <Th>Address</Th>
                    <Th>Status</Th>
                    <Th>Created</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tenantsQuery.data.data.map((tenant) => (
                    <tr key={tenant.id} className="hover:bg-slate-50">
                      <Td>
                        <Link to={`/tenants/${tenant.id}`} className="font-medium text-brand-700 hover:text-brand-800">
                          {tenant.name}
                        </Link>
                      </Td>
                      <Td className="font-mono text-xs">{tenant.id}</Td>
                      <Td>
                        <TenantStatusBadge status={tenant.status} />
                      </Td>
                      <Td className="whitespace-nowrap">{formatDateTime(tenant.created_at)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination meta={tenantsQuery.data.meta} onPageChange={list.setPage} />
            </>
          )
        )}
      </QueryState>

      <CreateTenantDialog open={isCreating} onClose={() => setIsCreating(false)} />
    </>
  )
}
