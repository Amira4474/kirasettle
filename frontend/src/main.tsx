import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import './index.css'
import { getAppContext } from './app/appContext'
import { createAppRouter } from './app/router'
import { AppErrorBoundary } from './components/shared/AppErrorBoundary'
import { ToastProvider } from './components/shared/toast/ToastProvider'
import { createQueryClient } from './lib/queryClient'

const rootElement = document.getElementById('root')

// getElementById returns `HTMLElement | null`. Checking explicitly (instead of
// the non-null assertion `!`) gives a clear error if index.html changes.
if (!rootElement) {
  throw new Error('Root element #root not found in index.html')
}

// Decide once, at startup, which app this hostname gets. Changing subdomain
// is a full page load, so this never changes while the app is running.
const centralDomain = import.meta.env.VITE_CENTRAL_DOMAIN ?? 'localhost'
const context = getAppContext(window.location.hostname, centralDomain)
const router = createAppRouter(context, centralDomain)
const queryClient = createQueryClient()

createRoot(rootElement).render(
  <StrictMode>
    {/* Providers wrap the whole app: the server-data cache and toast notifications. */}
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>
    </AppErrorBoundary>
  </StrictMode>,
)
