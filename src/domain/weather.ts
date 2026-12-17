/**
 * DOMAIN — the weather the dashboard shows: the wind now at EBBR and the next local days.
 * Speeds in knots, directions in degrees true the wind blows FROM.
 */

/** The next local days shown, today excluded. */
export const FORECAST_DAYS = 3
/** The airport's time zone: "today" and observation times are local. */
export const AIRPORT_TIME_ZONE = 'Europe/Brussels'

export interface CurrentWind {
  /** Local observation time, ISO without offset (`2026-12-17T14:15`), as Open-Meteo gives it. */
  time: string
  fromDeg: number
  speedKt: number
  gustKt: number | null
  /** WMO weather code; null when missing. */
  weatherCode: number | null
}

export interface DayForecast {
  /** Local date, `YYYY-MM-DD`. */
  date: string
  /** Dominant wind direction of the day. */
  fromDeg: number
  /** Strongest sustained wind of the day. */
  speedKt: number
  gustKt: number | null
  weatherCode: number | null
  precipitationMm: number | null
}

export interface Sky {
  label: string
  /** A whole Lucide icon name (the build bundles only whole names). */
  icon: string
}

/** WMO weather interpretation codes, grouped as Open-Meteo documents them. */
const SKIES: [number[], Sky][] = [
  [[0], { label: 'Clear', icon: 'i-lucide-sun' }],
  [[1, 2], { label: 'Partly cloudy', icon: 'i-lucide-cloud-sun' }],
  [[3], { label: 'Overcast', icon: 'i-lucide-cloud' }],
  [[45, 48], { label: 'Fog', icon: 'i-lucide-cloud-fog' }],
  [[51, 53, 55, 56, 57], { label: 'Drizzle', icon: 'i-lucide-cloud-drizzle' }],
  [[61, 63, 65, 66, 67, 80, 81, 82], { label: 'Rain', icon: 'i-lucide-cloud-rain' }],
  [[71, 73, 75, 77, 85, 86], { label: 'Snow', icon: 'i-lucide-cloud-snow' }],
  [[95, 96, 99], { label: 'Thunderstorm', icon: 'i-lucide-cloud-lightning' }],
]

const UNKNOWN_SKY: Sky = { label: 'Sky unknown', icon: 'i-lucide-circle-help' }

export function skyFor(code: number | null): Sky {
  if (code === null) return UNKNOWN_SKY
  return SKIES.find(([codes]) => codes.includes(code))?.[1] ?? UNKNOWN_SKY
}

const POINTS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
]

/** The 16-point compass name of a direction (`245` → `WSW`). */
export function compassPoint(deg: number): string {
  const normalised = ((deg % 360) + 360) % 360
  return POINTS[Math.round(normalised / 22.5) % 16]!
}

/** The days after `today` (both `YYYY-MM-DD`), at most FORECAST_DAYS, in date order. */
export function nextDays<T extends { date: string }>(days: T[], today: string): T[] {
  return days
    .filter((day) => day.date > today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, FORECAST_DAYS)
}
