import { isRouteErrorResponse, useRouteError } from 'react-router'
import { OctagonAlert } from 'lucide-react'

/**
 * React Router renders this (via `errorElement`) when a component in the
 * route throws while rendering. Without it, one bug would leave a blank page.
 */
export function RouteErrorPage() {
  // useRouteError() returns `unknown`: anything can be thrown in JavaScript,
  // so we narrow it before reading properties.
  const error = useRouteError()

  let message = 'Something went wrong while showing this page.'
  if (isRouteErrorResponse(error)) {
    message = `${error.status} ${error.statusText}`
  } else if (import.meta.env.DEV && error instanceof Error) {
    // Show the real message only in development; users get the generic text.
    message = error.message
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div role="alert" className="max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
        <OctagonAlert className="mx-auto size-10 text-red-500" aria-hidden="true" />
        <h1 className="mt-4 text-lg font-semibold text-slate-900">Unexpected error</h1>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        {/* A full reload is intentional here: it resets any broken in-memory state. */}
        <a href="/" className="mt-6 inline-block text-sm font-medium text-brand-700 hover:text-brand-800">
          Reload the app
        </a>
      </div>
    </main>
  )
}
