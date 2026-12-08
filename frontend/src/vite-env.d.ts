/**
 * Types for our own Vite environment variables.
 *
 * Vite exposes variables that start with VITE_ on `import.meta.env`. By
 * declaring them here, TypeScript knows they exist and what type they are.
 * They are optional (`?`) because frontend/.env may not define them.
 *
 * Never put secrets in VITE_ variables: they are bundled into public JavaScript.
 */
interface ImportMetaEnv {
  /** Base domain the app runs on: "localhost" locally, e.g. "kirasettle.app" in production. */
  readonly VITE_CENTRAL_DOMAIN?: string
}

/** The app's version from package.json, injected by Vite's `define` (see vite.config.ts). */
declare const __APP_VERSION__: string
