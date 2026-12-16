/**
 * DOMAIN — reading the weather: the sky from a WMO weather code, compass points, and which
 * local days the forecast shows.
 */

/** The forecast shows this many local days, starting tomorrow. */
export const FORECAST_DAYS = 3

export type SkyKind =
  | 'clear'
  | 'partly'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'showers'
  | 'thunder'
  | 'unknown'

export interface Sky {
  kind: SkyKind
  label: string
}

/** WMO weather interpretation codes (as Open-Meteo sends them), grouped. */
const SKY_CODES: [number[], Sky][] = [
  [[0], { kind: 'clear', label: 'Clear' }],
  [[1], { kind: 'partly', label: 'Mostly clear' }],
  [[2], { kind: 'partly', label: 'Partly cloudy' }],
  [[3], { kind: 'cloudy', label: 'Overcast' }],
  [[45, 48], { kind: 'fog', label: 'Fog' }],
  [[51, 53, 55, 56, 57], { kind: 'drizzle', label: 'Drizzle' }],
  [[61, 63, 65, 66, 67], { kind: 'rain', label: 'Rain' }],
  [[71, 73, 75, 77], { kind: 'snow', label: 'Snow' }],
  [[80, 81, 82], { kind: 'showers', label: 'Rain showers' }],
  [[85, 86], { kind: 'snow', label: 'Snow showers' }],
  [[95, 96, 99], { kind: 'thunder', label: 'Thunderstorm' }],
]

/** The sky for a WMO code; `unknown` for a missing or unlisted one. */
export function skyOf(code: number | null): Sky {
  const found = SKY_CODES.find(([codes]) => code !== null && codes.includes(code))
  return found ? found[1] : { kind: 'unknown', label: 'Sky not reported' }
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
] as const

export type CompassPoint = (typeof POINTS)[number]

/** The 16-point compass name of a direction in degrees (any number, wrapped). */
export function compassPoint(deg: number): CompassPoint {
  const wrapped = ((deg % 360) + 360) % 360
  return POINTS[Math.round(wrapped / 22.5) % 16]!
}

/**
 * The days to forecast: those strictly after `today` (local dates, `YYYY-MM-DD`), in order,
 * at most `count`. Today never shows, even if the API sends it.
 */
export function nextDays<T extends { date: string }>(
  days: T[],
  today: string,
  count = FORECAST_DAYS,
): T[] {
  return days
    .filter((day) => day.date > today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, Math.max(0, count))
}
