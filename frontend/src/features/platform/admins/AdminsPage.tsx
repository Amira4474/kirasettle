import { useState } from 'react'
import { KeyRound, Pencil, Plus } from 'lucide-react'
import { PageHeader } from '../../../components/shared/PageHeader'
import { Pagination } from '../../../components/shared/Pagination'
import { QueryState } from '../../../components/shared/QueryState'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Input } from '../../../components/ui/Input'
import { Table, Td, Th } from '../../../components/ui/Table'
import { useListParams } from '../../../hooks/useListParams'
import { formatDateTime } from '../../../lib/format'
import { toApiError } from '../../../lib/http'
import { useCurrentUser } from '../../auth/authContext'
import { OneTimePassword } from '../../users/OneTimePassword'
import { useAdminsQuery, useResetAdminPassword } from '../queries'
import type { PlatformAdminAccount } from '../types'
import { AdminFormDialog } from './AdminFormDialog'

type DialogState =
  | { kind: 'closed' }
  | { kind: 'create' }
  | { kind: 'edit'; admin: PlatformAdminAccount }
  | { kind: 'reset'; admin: PlatformAdminAccount }

/** /admins: KiraSettle staff who can sign in to this console. */
export function AdminsPage() {
  const me = useCurrentUser()
  const list = useListParams()
  const adminsQuery = useAdminsQuery(list.debouncedSearch, list.page)
  const [dialog, setDialog] = useState<DialogState>({ kind: 'closed' })
  const close = () => setDialog({ kind: 'closed' })

  return (
    <>
      <PageHeader
        title="Platform admins"
        description="KiraSettle staff who can sign in to this console. Every change is recorded in the audit log."
        actions={<Button icon={Plus} onClick={() => setDialog({ kind: 'create' })}>Add platform admin</Button>}
      />
      <Input label="Search" type="search" placeholder="Name or email" value={list.search} onChange={(e) => list.setSearch(e.target.value)} className="mb-4 max-w-sm" />

      <QueryState isPending={adminsQuery.isPending} error={adminsQuery.error} onRetry={() => adminsQuery.refetch()}>
        {adminsQuery.data && (
          <>
            <Table label="Platform admins">
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Status</Th>
                  <Th>Added</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminsQuery.data.data.map((admin) => (
                  <tr key={admin.id} className={admin.is_active ? undefined : 'text-slate-500'}>
                    <Td className="font-medium text-slate-900">
                      {admin.name}
                      {admin.id === me.id && <span className="ml-2 text-xs font-normal text-slate-500">(you)</span>}
                    </Td>
                    <Td>{admin.email}</Td>
                    <Td>{admin.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Inactive</Badge>}</Td>
                    <Td className="whitespace-nowrap">{formatDateTime(admin.created_at)}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <Button variant="ghost" size="sm" icon={Pencil} aria-label={`Edit ${admin.name}`} onClick={() => setDialog({ kind: 'edit', admin })}>Edit</Button>
                      {/* Your own password: "Change password" in the top bar, which keeps you signed in. */}
                      {admin.id !== me.id && (
                        <Button variant="ghost" size="sm" icon={KeyRound} aria-label={`Reset password for ${admin.name}`} onClick={() => setDialog({ kind: 'reset', admin })}>Reset password</Button>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={adminsQuery.data.meta} onPageChange={list.setPage} />
          </>
        )}
      </QueryState>

      {dialog.kind === 'create' && <AdminFormDialog isSelf={false} onClose={close} />}
      {dialog.kind === 'edit' && <AdminFormDialog admin={dialog.admin} isSelf={dialog.admin.id === me.id} onClose={close} />}
      {dialog.kind === 'reset' && <ResetAdminPasswordDialog admin={dialog.admin} onClose={close} />}
    </>
  )
}

function ResetAdminPasswordDialog({ admin, onClose }: { admin: PlatformAdminAccount; onClose: () => void }) {
  const reset = useResetAdminPassword()

  return (
    <Dialog
      open
      onClose={onClose}
      title={reset.data ? 'New password' : `Reset password for ${admin.name}?`}
      description={reset.data ? undefined : 'A new password is generated. The old one stops working, and they are signed out everywhere.'}
      footer={
        reset.data ? undefined : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={reset.isPending}>Cancel</Button>
            <Button variant="danger" isLoading={reset.isPending} onClick={() => reset.mutate(admin.id)}>Reset password</Button>
          </>
        )
      }
    >
      {reset.data && <OneTimePassword email={admin.email} password={reset.data} onDone={onClose} />}
      {reset.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{toApiError(reset.error).message}</p>}
    </Dialog>
  )
}
