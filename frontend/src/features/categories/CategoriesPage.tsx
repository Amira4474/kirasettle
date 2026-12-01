import { useState } from 'react'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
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
import { CategoryFormDialog } from './CategoryFormDialog'
import { useCategoriesQuery, useDeleteCategory } from './queries'
import type { Category } from './types'

/**
 * Which dialog is open. One state value instead of three booleans: only one
 * dialog can be open at a time, and the type says which category it is for.
 */
type DialogState =
  | { kind: 'closed' }
  | { kind: 'create' }
  | { kind: 'edit'; category: Category }
  | { kind: 'delete'; category: Category }

export function CategoriesPage() {
  const user = useCurrentUser()
  // Cashiers get a read-only list. The API enforces this too (CategoryPolicy):
  // hiding buttons is for convenience, not security.
  const canManage = user.role === 'admin'

  const list = useListParams()
  const categoriesQuery = useCategoriesQuery({ search: list.debouncedSearch, page: list.page })
  const [dialog, setDialog] = useState<DialogState>({ kind: 'closed' })
  const deleteCategory = useDeleteCategory()
  const { showToast } = useToast()

  const closeDialog = () => {
    deleteCategory.reset()
    setDialog({ kind: 'closed' })
  }

  function confirmDelete(category: Category) {
    deleteCategory.mutate(category.id, {
      onSuccess: () => {
        showToast(`"${category.name}" deleted.`)
        closeDialog()
      },
    })
  }

  return (
    <>
      <PageHeader
        title="Categories"
        description="Group your products so they are easier to find at the till."
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setDialog({ kind: 'create' })}>
              New category
            </Button>
          )
        }
      />

      <Input
        label="Search"
        type="search"
        placeholder="Category name"
        value={list.search}
        onChange={(event) => list.setSearch(event.target.value)}
        className="mb-4 max-w-sm"
      />

      <QueryState isPending={categoriesQuery.isPending} error={categoriesQuery.error} onRetry={() => categoriesQuery.refetch()}>
        {categoriesQuery.data?.data.length === 0 ? (
          <EmptyState
            icon={Tags}
            title={list.search ? 'No categories match your search' : 'No categories yet'}
            description={canManage ? 'Create categories such as "Beverages" or "Snacks".' : 'Your administrator has not created any categories yet.'}
          />
        ) : (
          categoriesQuery.data && (
            <>
              <Table label="Categories">
                <thead>
                  <tr>
                    <Th>Name</Th>
                    <Th>Description</Th>
                    {canManage && <Th className="text-right">Actions</Th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categoriesQuery.data.data.map((category) => (
                    <tr key={category.id}>
                      <Td className="font-medium text-slate-900">{category.name}</Td>
                      <Td className="text-slate-500">{category.description ?? '—'}</Td>
                      {canManage && (
                        <Td className="whitespace-nowrap text-right">
                          {/* aria-label names the row: "Edit Beverages", not just "Edit" ×20 for screen readers. */}
                          <Button variant="ghost" size="sm" icon={Pencil} aria-label={`Edit ${category.name}`} onClick={() => setDialog({ kind: 'edit', category })}>
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" icon={Trash2} aria-label={`Delete ${category.name}`} onClick={() => setDialog({ kind: 'delete', category })}>
                            Delete
                          </Button>
                        </Td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination meta={categoriesQuery.data.meta} onPageChange={list.setPage} />
            </>
          )
        )}
      </QueryState>

      <CategoryFormDialog
        open={dialog.kind === 'create' || dialog.kind === 'edit'}
        category={dialog.kind === 'edit' ? dialog.category : undefined}
        onClose={closeDialog}
      />

      {dialog.kind === 'delete' && (
        <ConfirmDialog
          open
          onClose={closeDialog}
          onConfirm={() => confirmDelete(dialog.category)}
          title={`Delete "${dialog.category.name}"?`}
          description="The category is removed permanently."
          confirmLabel="Delete category"
          tone="danger"
          isPending={deleteCategory.isPending}
          error={deleteCategory.error ? toApiError(deleteCategory.error).message : undefined}
        />
      )}
    </>
  )
}
