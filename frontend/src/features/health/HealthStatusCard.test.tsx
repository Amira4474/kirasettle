import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HealthStatusCard } from './HealthStatusCard'
import type { HealthResponse } from './types'

const healthyResponse: HealthResponse = {
  status: 'ok',
  app: 'KiraSettle',
  environment: 'testing',
  checks: { database: 'ok' },
  timestamp: '2026-11-30T12:00:00+00:00',
}

describe('HealthStatusCard', () => {
  it('shows a loading state, then the API status', async () => {
    // Replace the real fetch so the test needs no running backend.
    // (setup.ts restores the original after each test.)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(healthyResponse))

    render(<HealthStatusCard />)

    expect(screen.getByText('Checking API…')).toBeInTheDocument()
    // findBy* waits (retries) until the element appears: the fetch is asynchronous.
    expect(await screen.findByText('Online')).toBeInTheDocument()
    expect(screen.getByText('Connected')).toBeInTheDocument()
  })

  it('shows degraded status when the API returns 503', async () => {
    const degraded: HealthResponse = { ...healthyResponse, status: 'degraded', checks: { database: 'unreachable' } }
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(degraded, { status: 503 }))

    render(<HealthStatusCard />)

    expect(await screen.findByText('Degraded')).toBeInTheDocument()
    expect(screen.getByText('Unreachable')).toBeInTheDocument()
  })

  it('shows an error when the API cannot be reached', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    render(<HealthStatusCard />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the API.')
  })
})
