import { useSearchParams } from 'react-router'
import { useDebouncedValue } from './useDebouncedValue'

/**
 * Search text, page number and other filters of a list page, kept in the URL
 * query string (?search=&page=&status=…). Reload, Back/Forward and shared
 * links all keep the same view.
 *
 * Extracted from the tenants page once the categories page needed the same
 * thing: a custom Hook is the React way to reuse *stateful* logic, as a
 * plain function reuses calculations.
 */
export function useListParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const search = searchParams.get('search') ?? ''
  const rawPage = Number(searchParams.get('page') ?? '1')
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1

  // The input shows `search` instantly; API requests use the debounced value,
  // so typing "acme" sends one request, not four.
  const debouncedSearch = useDebouncedValue(search)

  /** Sets (or, for '', removes) one URL parameter. Changing a filter returns to page 1. */
  function setFilter(key: string, value: string) {
    // The functional form receives the *current* params, so other filters
    // already in the URL are kept.
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        if (key !== 'page') next.delete('page')
        return next
      },
      { replace: true }, // don't add a history entry per keystroke
    )
  }

  return {
    search,
    debouncedSearch,
    page,
    /** Any other filter in the URL, e.g. getFilter('status'); '' when absent. */
    getFilter: (key: string) => searchParams.get(key) ?? '',
    setFilter,
    setSearch: (value: string) => setFilter('search', value),
    setPage: (value: number) => setFilter('page', value > 1 ? String(value) : ''),
  }
}
