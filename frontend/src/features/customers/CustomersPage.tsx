import { useState } from 'react'
import { Link } from 'react-router'
import { Pencil, Plus, Trash2, Users } from 'lucide-react'
import { ConfirmDialog } from '../../components/shared/ConfirmDialog'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { Pagination } from '../../components/shared/Pagination'
import { QueryState } from '../../components/shared/QueryState'
import { useToast } from '../../components/shared/toast/toastContext'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Table, Td, Th } from '../../components/ui/Table'
import { useListParams } from '../../hooks/useListParams'
import { toApiError } from '../../lib/http'
import { useCurrentUser } from '../auth/authContext'
import { CustomerFormDialog } from './CustomerFormDialog'
import { useCustomersQuery, useDeleteCustomer } from './queries'
import type { Customer } from './types'

type DialogState = { kind: 'closed' } | { kind: 'create' } | { kind: 'edit'; customer: Customer } | { kind: 'delete'; customer: Customer }

export function CustomersPage() {
  const isAdmin = useCurrentUser().role === 'admin'
  const list = useListParams()
  const customersQuery = useCustomersQuery({ search: list.debouncedSearch, page: list.page })
  const deleteCustomer = useDeleteCustomer()
  const { showToast } = useToast()
  const [dialog, setDialog] = useState<DialogState>({ kind: 'closed' })

  const closeDialog = () => {
    deleteCustomer.reset()
    setDialog({ kind: 'closed' })
  }

  return (
    <>
      <PageHeader
        title="Customers"
        description="People you sell to. Cashiers can also add customers at the till."
        actions={<Button icon={Plus} onClick={() => setDialog({ kind: 'create' })}>New customer</Button>}
      />
      <Input label="Search" type="search" placeholder="Name, phone or email" value={list.search} onChange={(e) => list.setSearch(e.target.value)} className="mb-4 max-w-sm" />

      <QueryState isPending={customersQuery.isPending} error={customersQuery.error} onRetry={() => customersQuery.refetch()}>
        {customersQuery.data?.data.length === 0 ? (
          <EmptyState icon={Users} title={list.search ? 'No customers match your search' : 'No customers yet'} />
        ) : (
          customersQuery.data && (
            <>
              <Table label="Customers">
                <thead>
                  <tr>
                    <Th>Name</Th>
                    <Th>Phone</Th>
                    <Th>Email</Th>
                    <Th className="text-right">Sales</Th>
                    <Th className="text-right">Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customersQuery.data.data.map((customer) => (
                    <tr key={customer.id}>
                      <Td className="font-medium text-slate-900">{customer.name}</Td>
                      <Td>{customer.phone ?? '—'}</Td>
                      <Td>{customer.email ?? '—'}</Td>
                      <Td className="text-right tabular-nums">
                        {customer.sales_count ? (
                          <Link to={`/sales?customer=${customer.id}`} className="text-brand-700 hover:text-brand-800">{customer.sales_count}</Link>
                        ) : (
                          0
                        )}
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        <Button variant="ghost" size="sm" icon={Pencil} aria-label={`Edit ${customer.name}`} onClick={() => setDialog({ kind: 'edit', customer })}>Edit</Button>
                        {isAdmin && (
                          <Button variant="ghost" size="sm" icon={Trash2} aria-label={`Delete ${customer.name}`} onClick={() => setDialog({ kind: 'delete', customer })}>Delete</Button>
                        )}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination meta={customersQuery.data.meta} onPageChange={list.setPage} />
            </>
          )
        )}
      </QueryState>

      <CustomerFormDialog open={dialog.kind === 'create' || dialog.kind === 'edit'} customer={dialog.kind === 'edit' ? dialog.customer : undefined} onClose={closeDialog} />
      {dialog.kind === 'delete' && (
        <ConfirmDialog
          open
          onClose={closeDialog}
          onConfirm={() => deleteCustomer.mutate(dialog.customer.id, { onSuccess: () => { showToast(`${dialog.customer.name} deleted.`); closeDialog() } })}
          title={`Delete ${dialog.customer.name}?`}
          description="Customers with sales on record can't be deleted."
          confirmLabel="Delete customer"
          tone="danger"
          isPending={deleteCustomer.isPending}
          error={deleteCustomer.error ? toApiError(deleteCustomer.error).message : undefined}
        />
      )}
    </>
  )
}
