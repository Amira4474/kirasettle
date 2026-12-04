/**
 * Runs before every test file (configured in vite.config.ts → test.setupFiles).
 */
import '@testing-library/jest-dom/vitest' // adds matchers: toBeInTheDocument, toBeDisabled, toHaveAttribute...
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

/*
 * findBy… / waitFor wait up to 1 s by default. A page here only renders after
 * three requests (tenant → signed-in user → page data); with many test files
 * running in parallel (and on CI runners) that can take longer, which made
 * random tests fail. A longer limit costs nothing when tests pass: the wait
 * ends as soon as the element appears.
 */
configure({ asyncUtilTimeout: 5000 })

afterEach(() => {
  // Unmount components rendered by the previous test so tests don't affect each other.
  cleanup()
  // Undo vi.spyOn(...) mocks such as a mocked fetch.
  vi.restoreAllMocks()
})

/*
 * jsdom does not implement <dialog>'s showModal()/close(). This minimal
 * stand-in toggles the `open` attribute and fires "close" like a browser does.
 */
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}

/*
 * jsdom has no ResizeObserver, which Recharts' ResponsiveContainer uses to
 * measure itself. A no-op stand-in lets charts mount; tests read values from
 * the charts' table views, not from SVG.
 */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
