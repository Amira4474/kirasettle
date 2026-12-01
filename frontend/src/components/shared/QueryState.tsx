import type { ReactNode } from 'react'
import { OctagonAlert } from 'lucide-react'
import { toApiError } from '../../lib/http'
import { Button } from '../ui/Button'
import { Spinner } from '../ui/Spinner'

interface QueryStateProps {
  isPending: boolean
  error: unknown
  onRetry: () => void
  children: ReactNode
}

/**
 * The loading and error states every data page needs, in one place.
 * Renders `children` only once the data is there.
 */
export function QueryState({ isPending, error, onRetry, children }: QueryStateProps) {
  if (isPending) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
        <Spinner /> Loading…
      </div>
    )
  }

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-white py-12 text-center">
        <OctagonAlert className="size-8 text-red-500" aria-hidden="true" />
        <p className="text-sm text-slate-700">Could not load this data: {toApiError(error).message}</p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    )
  }

  return children
}
