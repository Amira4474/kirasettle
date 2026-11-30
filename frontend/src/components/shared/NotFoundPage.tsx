import { Link } from 'react-router'
import { EmptyState } from './EmptyState'

/** Rendered inside the layout for URLs that match no route. */
export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      description="The page you are looking for doesn't exist or has moved."
      action={
        // <Link> changes the URL without reloading the page (client-side navigation).
        // A plain <a href> would reload the whole app.
        <Link to="/" className="text-sm font-medium text-brand-700 hover:text-brand-800">
          Back to dashboard
        </Link>
      }
    />
  )
}
