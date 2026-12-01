import { describe, expect, it, vi } from 'vitest'
import { addDays, compactNumber, todayIn } from './dates'

describe('dates', () => {
  it("gives today's date in the shop's timezone, not the browser's", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-30T16:30:00Z')) // 00:30 on 1 Dec in Kuala Lumpur
    expect(todayIn('Asia/Kuala_Lumpur')).toBe('2026-12-01')
    expect(todayIn('UTC')).toBe('2026-11-30')
    vi.useRealTimers()
  })

  it('adds calendar days across month and year ends', () => {
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29') // leap year
  })

  it('formats compact axis ticks', () => {
    expect(compactNumber(950)).toBe('950')
    expect(compactNumber(12000)).toMatch(/12\s?K/)
  })
})
