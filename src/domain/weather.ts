/**
 * DOMAIN — weather words and units: wind speeds to knots, WMO weather codes to a sky, a
 * direction to its compass point, and the days of a forecast after today.
 */

/** Wind now at the airport, speeds in knots; any field may be missing from the answer. */
export interface CurrentWind {
  /** Local time of the observation, `YYYY-MM-DDTHH:MM` in the airport's zone. */
  time: string
  directionDeg: number | null
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
}

export interface ForecastDay {
  /** Local date, `YYYY-MM-DD`. */
  date: string
  /** Dominant direction the wind comes from. */
  directionDeg: number | null
  /** Strongest sustained wind of the day. */
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
  precipitationMm: number | null
}

export interface Weather {
  current: CurrentWind | null
  /** The next days after today, at most FORECAST_DAYS. */
  days: ForecastDay[]
}

/** Days of forecast shown, not counting today. */
export const FORECAST_DAYS = 3
export const KMH_PER_KT = 1.852
export const MPS_PER_KT = 1852 / 3600
export const MPH_PER_KT = 1.150779

/** A wind speed in the unit Open-Meteo names, in knots; null for an unknown unit. */
export function toKnots(value: number, unit: string): number | null {
  switch (unit.trim().toLowerCase()) {
    case 'kn':
    case 'kt':
    case 'knots':
      return value
    case 'km/h':
      return value / KMH_PER_KT
    case 'm/s':
      return value / MPS_PER_KT
    case 'mph':
      return value / MPH_PER_KT
    default:
      return null
  }
}

export type SkyKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'

export interface Sky {
  kind: SkyKind
  label: string
}

/** WMO 4677 weather interpretation codes, as Open-Meteo sends them. */
export function skyFromWmo(code: number | null): Sky | null {
  if (code === null || !Number.isInteger(code) || code < 0) return null
  if (code === 0) return { kind: 'clear', label: 'Clear sky' }
  if (code <= 2) return { kind: 'partly', label: 'Partly cloudy' }
  if (code === 3) return { kind: 'cloudy', label: 'Overcast' }
  if (code === 45 || code === 48) return { kind: 'fog', label: 'Fog' }
  if (code >= 51 && code <= 57) return { kind: 'drizzle', label: 'Drizzle' }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    return { kind: 'rain', label: code >= 80 ? 'Rain showers' : 'Rain' }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return { kind: 'snow', label: 'Snow' }
  if (code >= 95 && code <= 99) return { kind: 'storm', label: 'Thunderstorm' }
  return null
}

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const
export type CompassPoint = (typeof POINTS)[number]

/** The nearest of the eight compass points to a direction in degrees. */
export function compassPoint(deg: number): CompassPoint {
  const turn = ((deg % 360) + 360) % 360
  return POINTS[Math.round(turn / 45) % POINTS.length]!
}

/** The first `count` ISO dates (YYYY-MM-DD) strictly after `today`, in order. */
export function daysAfter(
  dates: readonly string[],
  today: string,
  count = FORECAST_DAYS,
): number[] {
  return dates
    .map((date, index) => ({ date, index }))
    .filter(({ date }) => date > today)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .slice(0, count)
    .map(({ index }) => index)
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Thu 18 Dec" for "2026-12-18"; the date itself when it isn't one. */
export function dayLabel(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) return isoDate
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCMonth() !== month - 1) return isoDate
  return `${WEEKDAYS[date.getUTCDay()]} ${day} ${MONTHS[month - 1]}`
}
