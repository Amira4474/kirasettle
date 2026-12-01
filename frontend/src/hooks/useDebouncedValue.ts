import { useEffect, useState } from 'react'

/**
 * Returns `value`, but only after it stopped changing for `delayMs`.
 *
 * Used for search boxes: typing "acme" should send one request, not four.
 * Each change starts a timer; the cleanup cancels the previous timer, so only
 * the last value "survives" the delay.
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
