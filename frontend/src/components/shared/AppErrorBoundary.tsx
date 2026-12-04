import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/**
 * Last line of defence for errors OUTSIDE the router (in the providers around
 * it). Errors inside pages are handled by the routes' errorElement.
 *
 * Error boundaries are one of the few React features that still need a class
 * component: there is no hook equivalent of getDerivedStateFromError /
 * componentDidCatch.
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  /** Called during rendering when a child throws: switch to the fallback UI. */
  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  /** Called after the fallback rendered: the place to report the error (e.g. to a logging service). */
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled application error', error, info.componentStack)
  }

  render() {
    if (!this.state.error) {
      return this.props.children
    }

    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div role="alert" className="max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">KiraSettle ran into a problem</h1>
          <p className="mt-2 text-sm text-slate-600">Reloading usually fixes it. If it keeps happening, please contact support.</p>
          {import.meta.env.DEV && <p className="mt-2 break-words font-mono text-xs text-red-700">{this.state.error.message}</p>}
          <button type="button" onClick={() => window.location.reload()} className="mt-6 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            Reload
          </button>
        </div>
      </div>
    )
  }
}
