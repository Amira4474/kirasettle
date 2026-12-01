import { useState } from 'react'
import { Archive, Package, Pencil, Plus } from 'lucide-react'
import { ConfirmDialog } from '../../components/shared/ConfirmDialog'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { Pagination } from '../../components/shared/Pagination'
import { QueryState } from '../../components/shared/QueryState'
import { useToast } from '../../components/shared/toast/toastContext'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Table, Td, Th } from '../../components/ui/Table'
import { useListParams } from '../../hooks/useListParams'
import { toApiError } from '../../lib/http'
import { useCurrentUser } from '../auth/authContext'
import { useCategoryOptionsQuery } from '../categories/queries'
import { useFormatMoney } from '../tenant/useFormatMoney'
import { ProductFormDialog } from './ProductFormDialog'
import { useArchiveProduct, useProductsQuery } from './queries'
import type { Product, ProductListParams } from './types'

type DialogState = { kind: 'closed' } | { kind: 'create' } | { kind: 'edit'; product: Product } | { kind: 'archive'; product: Product }

const statusOptions = [
  { value: '', label: 'Active and inactive' },
  { value: 'active', label: 'Active only' },
  { value: 'inactive', label: 'Inactive only' },
]

/** Narrows a URL value to the allowed statuses (a type predicate, as in tenantStatus.ts). */
function isStatus(value: string): value is ProductListParams['status'] {
  return value === '' || value === 'active' || value === 'inactive'
}

export function ProductsPage() {
  const user = useCurrentUser()
  const canManage = user.role === 'admin'
  const formatMoney = useFormatMoney()
  const list = useListParams()
  const status = list.getFilter('status')
  const params: ProductListParams = {
    search: list.debouncedSearch,
    categoryId: list.getFilter('category'),
    status: isStatus(status) ? status : '',
    lowStock: list.getFilter('low_stock') === '1',
    page: list.page,
  }

  const productsQuery = useProductsQuery(params)
  const categoriesQuery = useCategoryOptionsQuery()
  const archive = useArchiveProduct()
  const { showToast } = useToast()
  const [dialog, setDialog] = useState<DialogState>({ kind: 'closed' })

  const closeDialog = () => {
    archive.reset()
    setDialog({ kind: 'closed' })
  }

  const hasFilters = Boolean(list.search || params.categoryId || params.status || params.lowStock)

  return (
    <>
      <PageHeader
        title="Products"
        description="Your catalogue: prices, codes and stock levels."
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setDialog({ kind: 'create' })}>
              New product
            </Button>
          )
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
        <Input label="Search" type="search" placeholder="Name, SKU or barcode" value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        <Select
          label="Category"
          options={[{ value: '', label: 'All categories' }, ...(categoriesQuery.data ?? []).map((c) => ({ value: String(c.id), label: c.name }))]}
          value={params.categoryId}
          onChange={(e) => list.setFilter('category', e.target.value)}
        />
        <Select label="Status" options={statusOptions} value={params.status} onChange={(e) => list.setFilter('status', e.target.value)} />
        <Checkbox label="Low stock only" className="pb-2" checked={params.lowStock} onChange={(e) => list.setFilter('low_stock', e.target.checked ? '1' : '')} />
      </div>

      <QueryState isPending={productsQuery.isPending} error={productsQuery.error} onRetry={() => productsQuery.refetch()}>
        {productsQuery.data?.data.length === 0 ? (
          <EmptyState
            icon={Package}
            title={hasFilters ? 'No products match these filters' : 'No products yet'}
            description={canManage && !hasFilters ? 'Add your first product to start selling.' : undefined}
          />
        ) : (
          productsQuery.data && (
            <>
              <Table label="Products">
                <thead>
                  <tr>
                    <Th>Product</Th>
                    <Th>Category</Th>
                    <Th className="text-right">Price</Th>
                    <Th className="text-right">Stock</Th>
                    <Th>Status</Th>
                    {canManage && <Th className="text-right">Actions</Th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productsQuery.data.data.map((product) => (
                    <tr key={product.id}>
                      <Td>
                        <p className="font-medium text-slate-900">{product.name}</p>
                        <p className="font-mono text-xs text-slate-500">{product.sku}</p>
                      </Td>
                      <Td>{product.category.name}</Td>
                      {/* tabular-nums: digits of equal width, so amounts line up in the column. */}
                      <Td className="text-right tabular-nums">{formatMoney(product.price)}</Td>
                      <Td className="text-right tabular-nums">
                        <span className="inline-flex items-center gap-2">
                          {product.is_low_stock && <Badge tone="warning">Low</Badge>}
                          {product.stock_quantity}
                        </span>
                      </Td>
                      <Td>{product.is_active ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>}</Td>
                      {canManage && (
                        <Td className="whitespace-nowrap text-right">
                          <Button variant="ghost" size="sm" icon={Pencil} aria-label={`Edit ${product.name}`} onClick={() => setDialog({ kind: 'edit', product })}>
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" icon={Archive} aria-label={`Archive ${product.name}`} onClick={() => setDialog({ kind: 'archive', product })}>
                            Archive
                          </Button>
                        </Td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination meta={productsQuery.data.meta} onPageChange={list.setPage} />
            </>
          )
        )}
      </QueryState>

      <ProductFormDialog
        open={dialog.kind === 'create' || dialog.kind === 'edit'}
        product={dialog.kind === 'edit' ? dialog.product : undefined}
        onClose={closeDialog}
      />

      {dialog.kind === 'archive' && (
        <ConfirmDialog
          open
          onClose={closeDialog}
          onConfirm={() =>
            archive.mutate(dialog.product.id, {
              onSuccess: () => {
                showToast(`"${dialog.product.name}" archived.`)
                closeDialog()
              },
            })
          }
          title={`Archive "${dialog.product.name}"?`}
          description="It disappears from the catalogue and the point of sale. Past sales keep referring to it, and its SKU stays reserved."
          confirmLabel="Archive product"
          tone="danger"
          isPending={archive.isPending}
          error={archive.error ? toApiError(archive.error).message : undefined}
        />
      )}
    </>
  )
}
