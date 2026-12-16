import { compassPoint, TIMEZONE } from './weather'

export function kt(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : `${Math.round(value)} kt`
}

export function windText(directionFrom: number | null, speedKt: number | null): string {
  if (speedKt === null) return '—'
  if (directionFrom === null) return kt(speedKt)
  return `${compassPoint(directionFrom)} ${String(Math.round(directionFrom)).padStart(3, '0')}° · ${kt(speedKt)}`
}

/** Open-Meteo local time "2026-12-16T14:15" → "14:15". */
export function localClock(isoLocal: string | null): string {
  if (!isoLocal) return '—'
  const m = /T(\d{2}:\d{2})/.exec(isoLocal)
  return m ? m[1]! : isoLocal
}

/** "2026-12-17" → "Thu 17 Dec" (date only, no timezone shift). */
export function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  if (!y || !m || !d) return date
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)))
}

export function clockTime(date: Date | null): string {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: TIMEZONE }).format(date)
}
