/// <reference types="vitest/config" />
// ↑ Adds the `test` key to Vite's config type, so Vitest settings are type-checked.

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

// The app's version comes from package.json, the single place it is bumped per release.
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

/**
 * The version above is read once, when the dev server starts. Restart the dev
 * server when package.json changes, so a version bump shows up without
 * restarting the container.
 */
function restartOnPackageJsonChange(): Plugin {
  return {
    name: 'kirasettle:restart-on-package-json-change',
    apply: 'serve',
    configureServer(server) {
      const packageJson = fileURLToPath(new URL('./package.json', import.meta.url))
      server.watcher.add(packageJson)
      server.watcher.on('change', (file) => {
        if (file === packageJson) {
          server.config.logger.info('package.json changed, restarting to pick up the new version', { timestamp: true })
          void server.restart()
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), restartOnPackageJsonChange()],
  // Replaced at build time (and in tests) with the literal version string, e.g. "1.0.0".
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  server: {
    // Listen on all interfaces so nginx (another container) can reach Vite.
    host: true,
    port: 5173,
    strictPort: true,
    // The browser uses localhost, admin.localhost and {tenant}.localhost.
    // A leading dot allows the domain and every subdomain.
    allowedHosts: ['.localhost'],
    hmr: {
      // The browser reaches Vite through nginx on APP_PORT (80), not 5173,
      // so the hot-reload websocket must connect back on that port.
      clientPort: Number(process.env.VITE_HMR_CLIENT_PORT ?? 80),
    },
  },
  // Vitest reuses this file, so tests compile TSX exactly like the app does.
  test: {
    environment: 'jsdom', // a simulated browser DOM inside Node
    setupFiles: ['./src/test/setup.ts'],
  },
})
