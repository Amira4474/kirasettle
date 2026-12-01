import { QueryClient } from '@tanstack/react-query'
import { toApiError } from './http'

/**
 * One cache for all server data in the app (TanStack Query).
 *
 * staleTime: data younger than 30 s is considered fresh, so navigating back
 * to a page shows it instantly without refetching.
 * retry: network blips are retried once; 4xx answers (401, 403, 404, 422)
 * won't change by retrying, so they fail immediately.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) => {
          const status = toApiError(error).status
          if (status !== undefined && status >= 400 && status < 500) return false
          return failureCount < 1
        },
      },
    },
  })
}
