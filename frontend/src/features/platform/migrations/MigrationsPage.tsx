import { useState } from 'react'
import { DatabaseZap, Play } from 'lucide-react'
import { PageHeader } from '../../../components/shared/PageHeader'
import { Pagination } from '../../../components/shared/Pagination'
import { QueryState } from '../../../components/shared/QueryState'
import { useToast } from '../../../components/shared/toast/toastContext'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { Table, Td, Th } from '../../../components/ui/Table'
import { formatDateTime } from '../../../lib/format'
import { toApiError } from '../../../lib/http'
import { useMigrationRunsQuery, useMigrationStatusQuery, useRunMigrations } from '../queries'
import type { MigrationRun } from '../types'

/**
 * Tenant database migrations: which shops are behind, run them, and the
 * history of runs with their output.
 */
export function MigrationsPage() {
  const statusQuery = useMigrationStatusQuery()
  const [runsPage, setRunsPage] = useState(1)
  const runsQuery = useMigrationRunsQuery(runsPage)
  const runMigrations = useRunMigrations()
  const { showToast } = useToast()

  const outdated = statusQuery.data?.filter((row) => row.pending.length > 0) ?? []

  function run(tenantIds?: string[]) {
    runMigrations.mutate(tenantIds, {
      onSuccess: (runs) => {
        const failed = runs.filter((r) => r.status === 'failed').length
        showToast(
          failed ? `${failed} of ${runs.length} migration runs failed. See the history below.` : `Migrations ran for ${runs.length} shop(s).`,
          failed ? 'error' : 'success',
        )
      },
      onError: (error) => showToast(toApiError(error).message, 'error'),
    })
  }

  return (
    <>
      <PageHeader
        title="Migrations"
        description="Keep every shop's database on the same schema."
        actions={
          <Button icon={Play} isLoading={runMigrations.isPending} disabled={outdated.length === 0} onClick={() => run()}>
            Run for all shops
          </Button>
        }
      />

      <div className="space-y-6">
        <Card title="Shop databases" description={outdated.length ? `${outdated.length} shop(s) have pending migrations.` : 'All shops are up to date.'}>
          <QueryState isPending={statusQuery.isPending} error={statusQuery.error} onRetry={() => statusQuery.refetch()}>
            <ul className="divide-y divide-slate-100">
              {statusQuery.data?.map((row) => (
                <li key={row.tenant_id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-slate-900">
                      {row.name} <span className="font-mono text-xs text-slate-500">({row.tenant_id})</span>
                    </p>
                    {row.pending.length > 0 ? (
                      <ul className="mt-1 space-y-0.5 font-mono text-xs text-amber-800">
                        {row.pending.map((migration) => (
                          <li key={migration}>{migration}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-xs text-slate-500">Up to date</p>
                    )}
                  </div>
                  {row.pending.length > 0 ? (
                    <Button size="sm" variant="secondary" icon={DatabaseZap} disabled={runMigrations.isPending} onClick={() => run([row.tenant_id])}>
                      Run {row.pending.length} pending
                    </Button>
                  ) : (
                    <Badge tone="success">Up to date</Badge>
                  )}
                </li>
              ))}
            </ul>
          </QueryState>
        </Card>

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">Run history</h2>
          <QueryState isPending={runsQuery.isPending} error={runsQuery.error} onRetry={() => runsQuery.refetch()}>
            {runsQuery.data && runsQuery.data.data.length > 0 ? (
              <>
                <Table label="Migration runs">
                  <thead>
                    <tr>
                      <Th>Shop</Th>
                      <Th>Result</Th>
                      <Th>By</Th>
                      <Th>Started</Th>
                      <Th>Output</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {runsQuery.data.data.map((run) => (
                      <RunRow key={run.id} run={run} />
                    ))}
                  </tbody>
                </Table>
                <Pagination meta={runsQuery.data.meta} onPageChange={setRunsPage} />
              </>
            ) : (
              <p className="text-sm text-slate-500">No migration runs yet.</p>
            )}
          </QueryState>
        </section>
      </div>
    </>
  )
}

const runTone = { succeeded: 'success', failed: 'danger', running: 'neutral' } as const

function RunRow({ run }: { run: MigrationRun }) {
  return (
    <tr className="align-top">
      <Td className="font-mono text-xs">{run.tenant_id}</Td>
      <Td>
        <Badge tone={runTone[run.status]}>{run.status}</Badge>
      </Td>
      <Td>{run.admin?.name ?? 'System'}</Td>
      <Td className="whitespace-nowrap">{formatDateTime(run.started_at)}</Td>
      <Td>
        {run.output ? (
          // <details> is a native disclosure widget: collapsed by default, no state needed.
          <details>
            <summary className="cursor-pointer text-xs text-brand-700">Show output</summary>
            <pre className="mt-2 max-h-48 max-w-md overflow-auto whitespace-pre-wrap rounded bg-slate-900 p-3 text-xs text-slate-100">{run.output}</pre>
          </details>
        ) : (
          '—'
        )}
      </Td>
    </tr>
  )
}
