import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../../components/shared/PageHeader'
import { Pagination } from '../../../components/shared/Pagination'
import { QueryState } from '../../../components/shared/QueryState'
import { Table, Td, Th } from '../../../components/ui/Table'
import { formatDateTime } from '../../../lib/format'
import { useAuditLogQuery } from '../queries'
import { actorName, describeAction } from './describeAction'

export function AuditLogPage() {
  const [page, setPage] = useState(1)
  const auditQuery = useAuditLogQuery(page)

  return (
    <>
      <PageHeader title="Audit log" description="Every action taken on the platform, newest first." />
      <QueryState isPending={auditQuery.isPending} error={auditQuery.error} onRetry={() => auditQuery.refetch()}>
        {auditQuery.data && (
          <>
            <Table label="Audit log">
              <thead>
                <tr>
                  <Th>When</Th>
                  <Th>Who</Th>
                  <Th>Action</Th>
                  <Th>Shop</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditQuery.data.data.map((entry) => (
                  <tr key={entry.id}>
                    <Td className="whitespace-nowrap">{formatDateTime(entry.created_at)}</Td>
                    <Td>{actorName(entry)}</Td>
                    <Td>{describeAction(entry)}</Td>
                    <Td className="font-mono text-xs">
                      {entry.tenant_id ? (
                        <Link to={`/tenants/${entry.tenant_id}`} className="text-brand-700 hover:text-brand-800">
                          {entry.tenant_id}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={auditQuery.data.meta} onPageChange={setPage} />
          </>
        )}
      </QueryState>
    </>
  )
}
