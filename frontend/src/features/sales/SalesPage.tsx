import { Link } from 'react-router'
import { Receipt as ReceiptIcon } from 'lucide-react'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { Pagination } from '../../components/shared/Pagination'
import { QueryState } from '../../components/shared/QueryState'
import { Badge } from '../../components/ui/Badge'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Table, Td, Th } from '../../components/ui/Table'
import { useListParams } from '../../hooks/useListParams'
import { formatDateTime } from '../../lib/format'
import { useCurrentUser } from '../auth/authContext'
import { useFormatMoney } from '../tenant/useFormatMoney'
import { useSalesQuery } from './queries'
import type { SaleListParams } from './types'

const statusOptions = [
  { value: '', label: 'All' },
  { value: 'completed', label: 'Completed' },
  { value: 'voided', label: 'Voided' },
]

function isStatus(value: string): value is SaleListParams['status'] {
  return value === '' || value === 'completed' || value === 'voided'
}

export function SalesPage() {
  const isAdmin = useCurrentUser().role === 'admin'
  const formatMoney = useFormatMoney()
  const list = useListParams()
  const status = list.getFilter('status')
  const salesQuery = useSalesQuery({
    search: list.debouncedSearch,
    status: isStatus(status) ? status : '',
    from: list.getFilter('from'),
    to: list.getFilter('to'),
    customerId: list.getFilter('customer'),
    page: list.page,
  })

  return (
    <>
      <PageHeader title="Sales" description={isAdmin ? 'Every sale in the shop, newest first.' : 'Your sales, newest first.'} />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input label="Receipt number" type="search" placeholder="KS-…" value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        <Select label="Status" options={statusOptions} value={status} onChange={(e) => list.setFilter('status', e.target.value)} />
        <Input label="From" type="date" value={list.getFilter('from')} onChange={(e) => list.setFilter('from', e.target.value)} />
        <Input label="To" type="date" value={list.getFilter('to')} onChange={(e) => list.setFilter('to', e.target.value)} />
      </div>

      <QueryState isPending={salesQuery.isPending} error={salesQuery.error} onRetry={() => salesQuery.refetch()}>
        {salesQuery.data?.data.length === 0 ? (
          <EmptyState icon={ReceiptIcon} title="No sales found" description="Completed sales from the point of sale appear here." />
        ) : (
          salesQuery.data && (
            <>
              <Table label="Sales">
                <thead>
                  <tr>
                    <Th>Receipt</Th>
                    <Th>Date</Th>
                    {isAdmin && <Th>Cashier</Th>}
                    <Th>Customer</Th>
                    <Th>Payment</Th>
                    <Th className="text-right">Total</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salesQuery.data.data.map((sale) => (
                    <tr key={sale.id}>
                      <Td>
                        <Link to={`/sales/${sale.id}`} className="font-mono text-sm font-medium text-brand-700 hover:text-brand-800">{sale.receipt_no}</Link>
                      </Td>
                      <Td className="whitespace-nowrap">{formatDateTime(sale.created_at)}</Td>
                      {isAdmin && <Td>{sale.cashier.name}</Td>}
                      <Td>{sale.customer?.name ?? '—'}</Td>
                      <Td className="capitalize">{sale.payment_method}</Td>
                      <Td className={`text-right tabular-nums ${sale.status === 'voided' ? 'text-slate-500 line-through' : 'font-medium text-slate-900'}`}>{formatMoney(sale.total)}</Td>
                      <Td>{sale.status === 'voided' ? <Badge tone="danger">Voided</Badge> : <Badge tone="success">Completed</Badge>}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination meta={salesQuery.data.meta} onPageChange={list.setPage} />
            </>
          )
        )}
      </QueryState>
    </>
  )
}
