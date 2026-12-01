/**
 * Calendar dates ("2026-12-01") in the SHOP's timezone.
 *
 * The browser may be in a different timezone than the shop (an owner checking
 * from abroad), and "today" must mean the shop's today, the same rule the API uses.
 */

/** Today's date in a timezone, e.g. todayIn('Asia/Kuala_Lumpur') → "2026-12-01". */
export function todayIn(timeZone: string): string {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date())
}

/** "2026-12-01" + 6 → "2026-12-07". Pure calendar arithmetic in UTC: no DST surprises. */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

/** "2026-12-01" → "Tue 1" for chart axes. */
export function shortDayLabel(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)))
  return `${weekday} ${day}`
}

/** 12000 → "12K", 1500000 → "1.5M": compact axis ticks. */
export function compactNumber(value: number): string {
  return new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}
