/**
 * Runs before every test file (configured in vite.config.ts → test.setupFiles).
 */
import '@testing-library/jest-dom/vitest' // adds matchers: toBeInTheDocument, toBeDisabled, toHaveAttribute...
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(() => {
  // Unmount components rendered by the previous test so tests don't affect each other.
  cleanup()
  // Undo vi.spyOn(...) mocks such as a mocked fetch.
  vi.restoreAllMocks()
})
