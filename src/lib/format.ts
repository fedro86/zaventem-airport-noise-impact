import { TIMEZONE } from './weather'

export function formatKnots(value: number | null): string {
  return value === null ? '—' : `${Math.round(value)} kt`
}

export function formatDegrees(value: number | null): string {
  return value === null ? '—' : `${String(Math.round(value) % 360).padStart(3, '0')}°`
}

export function formatFeet(meters: number): string {
  return `${Math.round(meters / 0.3048 / 100) * 100} ft`
}

/** Unix seconds → "14:05" in Brussels time. */
export function formatUnixTime(seconds: number | null): string {
  if (seconds === null) return '—'
  return new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' }).format(new Date(seconds * 1000))
}

/** Open-Meteo local ISO time ("2026-12-15T14:00") → "14:00", without timezone conversion. */
export function formatLocalIsoTime(iso: string | null): string {
  if (!iso) return '—'
  const match = /T(\d{2}:\d{2})/.exec(iso)
  return match ? match[1]! : iso
}

/** "2026-12-16" → "Wed 16 Dec". Parsed as a calendar date, not a moment in time. */
export function formatDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  if (!y || !m || !d) return date
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(Date.UTC(y, m - 1, d)))
}
