import { useState } from 'react'
import { KeyRound, Pencil, Plus } from 'lucide-react'
import { PageHeader } from '../../components/shared/PageHeader'
import { Pagination } from '../../components/shared/Pagination'
import { QueryState } from '../../components/shared/QueryState'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { Table, Td, Th } from '../../components/ui/Table'
import { useListParams } from '../../hooks/useListParams'
import { toApiError } from '../../lib/http'
import { useCurrentUser } from '../auth/authContext'
import { OneTimePassword } from './OneTimePassword'
import { useResetPassword, useUsersQuery } from './queries'
import type { StaffUser } from './types'
import { UserFormDialog } from './UserFormDialog'

type DialogState = { kind: 'closed' } | { kind: 'create' } | { kind: 'edit'; user: StaffUser } | { kind: 'reset'; user: StaffUser }

/** /users (shop admins): staff accounts, roles and access. */
export function UsersPage() {
  const me = useCurrentUser()
  const list = useListParams()
  const usersQuery = useUsersQuery(list.debouncedSearch, list.page)
  const [dialog, setDialog] = useState<DialogState>({ kind: 'closed' })
  const close = () => setDialog({ kind: 'closed' })

  return (
    <>
      <PageHeader
        title="Users"
        description="Who can sign in to the shop, and what they can do."
        actions={<Button icon={Plus} onClick={() => setDialog({ kind: 'create' })}>New staff account</Button>}
      />
      <Input label="Search" type="search" placeholder="Name or email" value={list.search} onChange={(e) => list.setSearch(e.target.value)} className="mb-4 max-w-sm" />

      <QueryState isPending={usersQuery.isPending} error={usersQuery.error} onRetry={() => usersQuery.refetch()}>
        {usersQuery.data && (
          <>
            <Table label="Users">
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Role</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersQuery.data.data.map((user) => (
                  <tr key={user.id} className={user.is_active ? undefined : 'text-slate-500'}>
                    <Td className="font-medium text-slate-900">
                      {user.name}
                      {user.id === me.id && <span className="ml-2 text-xs font-normal text-slate-500">(you)</span>}
                    </Td>
                    <Td>{user.email}</Td>
                    <Td>{user.role === 'admin' ? <Badge tone="brand">Administrator</Badge> : <Badge>Cashier</Badge>}</Td>
                    <Td>{user.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Inactive</Badge>}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <Button variant="ghost" size="sm" icon={Pencil} aria-label={`Edit ${user.name}`} onClick={() => setDialog({ kind: 'edit', user })}>Edit</Button>
                      {user.id !== me.id && (
                        <Button variant="ghost" size="sm" icon={KeyRound} aria-label={`Reset password for ${user.name}`} onClick={() => setDialog({ kind: 'reset', user })}>Reset password</Button>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={usersQuery.data.meta} onPageChange={list.setPage} />
          </>
        )}
      </QueryState>

      {dialog.kind === 'create' && <UserFormDialog isSelf={false} onClose={close} />}
      {dialog.kind === 'edit' && <UserFormDialog user={dialog.user} isSelf={dialog.user.id === me.id} onClose={close} />}
      {dialog.kind === 'reset' && <ResetPasswordDialog user={dialog.user} onClose={close} />}
    </>
  )
}

function ResetPasswordDialog({ user, onClose }: { user: StaffUser; onClose: () => void }) {
  const reset = useResetPassword()

  return (
    <Dialog
      open
      onClose={onClose}
      title={reset.data ? 'New password' : `Reset password for ${user.name}?`}
      description={reset.data ? undefined : 'A new password is generated. The old one stops working, and they are signed out on other devices.'}
      footer={
        reset.data ? undefined : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={reset.isPending}>Cancel</Button>
            <Button variant="danger" isLoading={reset.isPending} onClick={() => reset.mutate(user.id)}>Reset password</Button>
          </>
        )
      }
    >
      {reset.data && <OneTimePassword email={user.email} password={reset.data} onDone={onClose} />}
      {reset.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{toApiError(reset.error).message}</p>}
    </Dialog>
  )
}
