/// <reference types="vitest/config" />
// ↑ Adds the `test` key to Vite's config type, so Vitest settings are type-checked.

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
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
