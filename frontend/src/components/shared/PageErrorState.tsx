import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router'
import { OctagonAlert } from 'lucide-react'
import { Button } from '../ui/Button'

/**
 * Shown INSIDE the layout when a single page crashes while rendering (e.g. the
 * API returned data the page didn't expect). The sidebar and top bar keep
 * working, so the user can simply go elsewhere.
 */
export function PageErrorState() {
  const error = useRouteError()
  const navigate = useNavigate()

  const detail = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error instanceof Error ? error.message : null

  return (
    <div role="alert" className="flex flex-col items-center rounded-xl border border-red-200 bg-white px-6 py-12 text-center">
      <OctagonAlert className="size-10 text-red-500" aria-hidden="true" />
      <h1 className="mt-4 text-lg font-semibold text-slate-900">This page couldn't be displayed</h1>
      <p className="mt-1 max-w-md text-sm text-slate-600">Something went wrong while showing this page. The rest of the app still works.</p>
      {import.meta.env.DEV && detail && <p className="mt-2 max-w-md break-words font-mono text-xs text-red-700">{detail}</p>}
      <div className="mt-6 flex gap-3">
        {/* navigate(0) re-runs the current route: a cheap "try again". */}
        <Button variant="secondary" onClick={() => navigate(0)}>Try again</Button>
        <Button onClick={() => navigate('/')}>Go to the start page</Button>
      </div>
    </div>
  )
}
