import { useState } from 'react'
import { Link } from 'react-router'
import { History, PackagePlus, SlidersHorizontal, Warehouse } from 'lucide-react'
import { EmptyState } from '../../components/shared/EmptyState'
import { Pagination } from '../../components/shared/Pagination'
import { QueryState } from '../../components/shared/QueryState'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { Input } from '../../components/ui/Input'
import { Table, Td, Th } from '../../components/ui/Table'
import { useListParams } from '../../hooks/useListParams'
import { useCurrentUser } from '../auth/authContext'
import { useProductsQuery } from '../products/queries'
import type { Product } from '../products/types'
import { StockChangeDialog, type StockChangeMode } from './StockChangeDialog'

/** /inventory: current stock per product, with the actions that change it. */
export function StockLevelsPage() {
  const canChangeStock = useCurrentUser().role === 'admin'
  const list = useListParams()
  const lowStock = list.getFilter('low_stock') === '1'
  // Reuses the products API: stock levels ARE product data. Archived products are excluded there.
  const productsQuery = useProductsQuery({ search: list.debouncedSearch, categoryId: '', status: '', lowStock, page: list.page })
  const [change, setChange] = useState<{ mode: StockChangeMode; product: Product } | null>(null)

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input label="Search" type="search" placeholder="Name, SKU or barcode" value={list.search} onChange={(e) => list.setSearch(e.target.value)} className="sm:w-80" />
        <Checkbox label="Low stock only" className="pb-2" checked={lowStock} onChange={(e) => list.setFilter('low_stock', e.target.checked ? '1' : '')} />
      </div>

      <QueryState isPending={productsQuery.isPending} error={productsQuery.error} onRetry={() => productsQuery.refetch()}>
        {productsQuery.data?.data.length === 0 ? (
          <EmptyState icon={Warehouse} title={lowStock ? 'Nothing is low on stock' : 'No products found'} />
        ) : (
          productsQuery.data && (
            <>
              <Table label="Stock levels">
                <thead>
                  <tr>
                    <Th>Product</Th>
                    <Th className="text-right">In stock</Th>
                    <Th className="text-right">Reorder at</Th>
                    <Th className="text-right">Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productsQuery.data.data.map((product) => (
                    <tr key={product.id}>
                      <Td>
                        <p className="font-medium text-slate-900">
                          {product.name} {!product.is_active && <Badge>Inactive</Badge>}
                        </p>
                        <p className="font-mono text-xs text-slate-500">{product.sku}</p>
                      </Td>
                      <Td className="text-right tabular-nums">
                        <span className="inline-flex items-center gap-2">
                          {product.is_low_stock && <Badge tone="warning">Low</Badge>}
                          <span className="font-semibold text-slate-900">{product.stock_quantity}</span>
                        </span>
                      </Td>
                      <Td className="text-right tabular-nums">{product.reorder_level}</Td>
                      <Td className="whitespace-nowrap text-right">
                        {canChangeStock && (
                          <>
                            <Button variant="ghost" size="sm" icon={PackagePlus} aria-label={`Receive stock for ${product.name}`} onClick={() => setChange({ mode: 'stock-in', product })}>
                              Stock in
                            </Button>
                            <Button variant="ghost" size="sm" icon={SlidersHorizontal} aria-label={`Adjust stock for ${product.name}`} onClick={() => setChange({ mode: 'adjust', product })}>
                              Adjust
                            </Button>
                          </>
                        )}
                        {/* The history is the movements tab, pre-filtered through the URL. */}
                        <Link
                          to={`/inventory/movements?product=${product.id}`}
                          aria-label={`Stock history for ${product.name}`}
                          className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100"
                        >
                          <History className="size-4" aria-hidden="true" /> History
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination meta={productsQuery.data.meta} onPageChange={list.setPage} />
            </>
          )
        )}
      </QueryState>

      {change && <StockChangeDialog mode={change.mode} product={change.product} onClose={() => setChange(null)} />}
    </>
  )
}
