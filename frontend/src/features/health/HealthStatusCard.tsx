import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'
import { toApiError } from '../../lib/http'
import { fetchHealth } from './health.api'
import type { HealthResponse } from './types'

/**
 * The three things this component can be showing, as a *discriminated union*.
 * The `state` field is the discriminant: once you check `state === 'success'`,
 * TypeScript knows `data` exists. With three separate useState calls
 * (isLoading, data, error) you could accidentally have loading AND error at once.
 */
type HealthState =
  | { state: 'loading' }
  | { state: 'success'; data: HealthResponse }
  | { state: 'error'; message: string }

export function HealthStatusCard() {
  const [health, setHealth] = useState<HealthState>({ state: 'loading' })

  // useEffect runs *after* React has rendered the component to the screen.
  // It is where we "synchronise with something outside React", here the API.
  // The empty dependency array [] means: run once when the component appears.
  useEffect(() => {
    const controller = new AbortController()

    fetchHealth(controller.signal)
      .then((data) => setHealth({ state: 'success', data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return // we cancelled it ourselves
        setHealth({ state: 'error', message: toApiError(error).message })
      })

    // The cleanup function runs when the component disappears (and, in
    // development StrictMode, once immediately to surface missing cleanups).
    // Aborting stops a stale request from updating state later.
    return () => controller.abort()
  }, [])

  return (
    <Card title="System status" description="API and database connectivity">
      <HealthStatusBody health={health} />
    </Card>
  )
}

/** Picks what to show for each state. Kept separate so each branch reads simply. */
function HealthStatusBody({ health }: { health: HealthState }) {
  if (health.state === 'loading') {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Spinner size="sm" /> Checking API…
      </div>
    )
  }

  if (health.state === 'error') {
    return (
      <div role="alert" className="space-y-1 text-sm">
        <Badge tone="danger">Offline</Badge>
        <p className="font-medium text-slate-900">Cannot reach the API.</p>
        <p className="text-slate-500">{health.message}</p>
      </div>
    )
  }

  // Here TypeScript has narrowed `health` to the success variant.
  const { data } = health

  return (
    <dl className="grid grid-cols-[max-content_1fr] items-center gap-x-6 gap-y-3 text-sm">
      <dt className="text-slate-500">API</dt>
      <dd>
        <Badge tone={data.status === 'ok' ? 'success' : 'warning'}>
          {data.status === 'ok' ? 'Online' : 'Degraded'}
        </Badge>
      </dd>
      <dt className="text-slate-500">Database</dt>
      <dd>
        <Badge tone={data.checks.database === 'ok' ? 'success' : 'danger'}>
          {data.checks.database === 'ok' ? 'Connected' : 'Unreachable'}
        </Badge>
      </dd>
      <dt className="text-slate-500">Environment</dt>
      <dd className="font-medium text-slate-900">{data.environment}</dd>
      <dt className="text-slate-500">Checked at</dt>
      <dd className="font-medium text-slate-900">{new Date(data.timestamp).toLocaleString()}</dd>
    </dl>
  )
}
