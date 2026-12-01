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

  /**
   * Sets (or, for '', removes) several URL parameters in ONE update.
   * Changing any filter returns to page 1.
   *
   * Several filters must change together (e.g. a date range's from AND to):
   * two separate setSearchParams calls in one event would each start from the
   * same, current URL, and the second would overwrite the first.
   */
  function setFilters(changes: Record<string, string>) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        if (!('page' in changes)) next.delete('page')
        return next
      },
      { replace: true }, // don't add a history entry per keystroke
    )
  }

  /** Sets (or, for '', removes) one URL parameter. */
  function setFilter(key: string, value: string) {
    setFilters({ [key]: value })
  }

  return {
    search,
    debouncedSearch,
    page,
    /** Any other filter in the URL, e.g. getFilter('status'); '' when absent. */
    getFilter: (key: string) => searchParams.get(key) ?? '',
    setFilter,
    setFilters,
    setSearch: (value: string) => setFilter('search', value),
    setPage: (value: number) => setFilter('page', value > 1 ? String(value) : ''),
  }
}
