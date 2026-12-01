import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { useListParams } from './useListParams'

/** Runs the hook inside a router at `url`, and returns it plus the router. */
function setup(url: string) {
  let hook: ReturnType<typeof useListParams> | undefined
  function Probe() {
    hook = useListParams()
    return null
  }
  const router = createMemoryRouter([{ path: '/', element: <Probe /> }], { initialEntries: [url] })
  renderHook(() => null, { wrapper: ({ children }: { children: ReactNode }) => <><RouterProvider router={router} />{children}</> })
  return { router, hook: () => hook! }
}

describe('useListParams', () => {
  it('changes several filters in one update and returns to page 1', () => {
    const { router, hook } = setup('/?status=active&page=3')

    act(() => hook().setFilters({ from: '2026-11-01', to: '2026-11-30' }))

    expect(router.state.location.search).toBe('?status=active&from=2026-11-01&to=2026-11-30')
  })

  it('reads search and page with safe defaults', () => {
    const { hook } = setup('/?search=cola&page=abc')

    expect(hook().search).toBe('cola')
    expect(hook().page).toBe(1)
  })
})
