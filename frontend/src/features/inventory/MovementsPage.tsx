import { Link } from 'react-router'
import { ScrollText, X } from 'lucide-react'
import { EmptyState } from '../../components/shared/EmptyState'
import { Pagination } from '../../components/shared/Pagination'
import { QueryState } from '../../components/shared/QueryState'
import { Badge } from '../../components/ui/Badge'
import { Select } from '../../components/ui/Select'
import { Table, Td, Th } from '../../components/ui/Table'
import { useListParams } from '../../hooks/useListParams'
import { formatDateTime } from '../../lib/format'
import { formatChange, isMovementType, movementTypeLabel, movementTypeTone } from './movementTypes'
import { useMovementsQuery } from './queries'

const typeOptions = [{ value: '', label: 'All types' }, ...Object.entries(movementTypeLabel).map(([value, label]) => ({ value, label }))]

/** /inventory/movements: the stock ledger, newest first. ?product= narrows it to one product. */
export function MovementsPage() {
  const list = useListParams()
  const typeParam = list.getFilter('type')
  const productId = list.getFilter('product')
  const movementsQuery = useMovementsQuery({ productId, type: isMovementType(typeParam) ? typeParam : '', page: list.page })
  const productName = movementsQuery.data?.data[0]?.product.name

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <Select label="Type" options={typeOptions} value={typeParam} onChange={(e) => list.setFilter('type', e.target.value)} className="sm:w-56" />
        {productId && (
          <p className="flex items-center gap-2 pb-2 text-sm text-slate-600">
            History of <span className="font-medium text-slate-900">{productName ?? `product #${productId}`}</span>
            <Link to="/inventory/movements" className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-brand-700 hover:bg-brand-50">
              <X className="size-3.5" aria-hidden="true" /> Show all products
            </Link>
          </p>
        )}
      </div>

      <QueryState isPending={movementsQuery.isPending} error={movementsQuery.error} onRetry={() => movementsQuery.refetch()}>
        {movementsQuery.data?.data.length === 0 ? (
          <EmptyState icon={ScrollText} title="No stock movements yet" description="Receiving stock and adjustments are recorded here." />
        ) : (
          movementsQuery.data && (
            <>
              <Table label="Stock movements">
                <thead>
                  <tr>
                    <Th>When</Th>
                    <Th>Product</Th>
                    <Th>Type</Th>
                    <Th className="text-right">Change</Th>
                    <Th className="text-right">Stock after</Th>
                    <Th>Reason / note</Th>
                    <Th>By</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movementsQuery.data.data.map((movement) => (
                    <tr key={movement.id}>
                      <Td className="whitespace-nowrap">{formatDateTime(movement.created_at)}</Td>
                      <Td>
                        <p className="font-medium text-slate-900">{movement.product.name}</p>
                        <p className="font-mono text-xs text-slate-500">{movement.product.sku}</p>
                      </Td>
                      <Td>
                        <Badge tone={movementTypeTone[movement.type]}>{movementTypeLabel[movement.type]}</Badge>
                      </Td>
                      <Td className={`text-right font-semibold tabular-nums ${movement.quantity > 0 ? 'text-green-700' : 'text-red-700'}`}>
                        {formatChange(movement.quantity)}
                      </Td>
                      <Td className="text-right tabular-nums">{movement.balance_after}</Td>
                      <Td className="text-slate-500">{movement.reason ?? '—'}</Td>
                      <Td>{movement.user.name}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination meta={movementsQuery.data.meta} onPageChange={list.setPage} />
            </>
          )
        )}
      </QueryState>
    </>
  )
}
