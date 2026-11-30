import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import './index.css'
import { getAppContext } from './app/appContext'
import { createAppRouter } from './app/router'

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

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
