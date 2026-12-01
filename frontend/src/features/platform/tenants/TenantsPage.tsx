import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import { EmptyState } from '../../../components/shared/EmptyState'
import { PageHeader } from '../../../components/shared/PageHeader'
import { Pagination } from '../../../components/shared/Pagination'
import { QueryState } from '../../../components/shared/QueryState'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { Table, Td, Th } from '../../../components/ui/Table'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import { formatDateTime } from '../../../lib/format'
import { useTenantsQuery } from '../queries'
import type { TenantFilters } from '../types'
import { CreateTenantDialog } from './CreateTenantDialog'
import { isTenantStatus, tenantStatusOptions } from './tenantStatus'
import { TenantStatusBadge } from './TenantStatusBadge'

/** Reads the filters from the URL (?search=&status=&page=), with safe defaults. */
function filtersFrom(params: URLSearchParams): TenantFilters {
  const status = params.get('status') ?? ''
  const page = Number(params.get('page') ?? '1')
  return {
    search: params.get('search') ?? '',
    // isTenantStatus is a type predicate: no `as` cast needed.
    status: isTenantStatus(status) ? status : '',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}

/**
 * Tenant list. The filters live in the URL query string instead of useState:
 * reload, Back/Forward and sharing a link all keep the same view.
 */
export function TenantsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = filtersFrom(searchParams)
  const [isCreating, setIsCreating] = useState(false)

  function updateFilters(changes: Partial<TenantFilters>) {
    const next = { ...filters, page: 1, ...changes } // any filter change goes back to page 1
    const params = new URLSearchParams()
    if (next.search) params.set('search', next.search)
    if (next.status) params.set('status', next.status)
    if (next.page > 1) params.set('page', String(next.page))
    setSearchParams(params, { replace: true })
  }

  // The search box writes to the URL on every keystroke (cheap), but the API
  // request uses the debounced text: typing "acme" sends one request, not four.
  // Debouncing a plain string, not the whole filters object, because a new
  // object is created on every render and would restart the timer forever.
  const debouncedSearch = useDebouncedValue(filters.search)
  const tenantsQuery = useTenantsQuery({ ...filters, search: debouncedSearch })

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
          value={filters.search}
          onChange={(event) => updateFilters({ search: event.target.value })}
          className="flex-1"
        />
        <Select
          label="Status"
          options={tenantStatusOptions}
          value={filters.status}
          onChange={(event) => updateFilters({ status: isTenantStatus(event.target.value) ? event.target.value : '' })}
          className="sm:w-48"
        />
      </div>

      <QueryState isPending={tenantsQuery.isPending} error={tenantsQuery.error} onRetry={() => tenantsQuery.refetch()}>
        {tenantsQuery.data && tenantsQuery.data.data.length === 0 ? (
          <EmptyState
            title={filters.search || filters.status ? 'No shops match these filters' : 'No shops yet'}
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
              <Pagination meta={tenantsQuery.data.meta} onPageChange={(page) => updateFilters({ page })} />
            </>
          )
        )}
      </QueryState>

      <CreateTenantDialog open={isCreating} onClose={() => setIsCreating(false)} />
    </>
  )
}
