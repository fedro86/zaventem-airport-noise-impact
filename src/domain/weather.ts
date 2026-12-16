/**
 * DOMAIN — weather rules: wind speeds in knots, compass points, WMO sky codes and the
 * forecast days to show (the next three local days, today excluded). Tested in weather.test.ts.
 */
import { normalizeDegrees } from '@/domain/geo'

/** Knots per unit, for the wind speed units Open-Meteo may answer with. */
const KNOTS_PER: Record<string, number> = {
  kn: 1,
  kt: 1,
  'km/h': 1 / 1.852,
  'm/s': 3600 / 1852,
  mph: 1609.344 / 1852,
}

/** A speed in `unit` converted to knots; null for a unit we do not know. */
export function toKnots(value: number, unit: string): number | null {
  const factor = KNOTS_PER[unit.trim().toLowerCase()]
  return factor === undefined ? null : value * factor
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

/** The 16-point compass name of a direction in degrees. */
export function compassPoint(deg: number): CompassPoint {
  return POINTS[Math.round(normalizeDegrees(deg) / 22.5) % 16]!
}

export interface Sky {
  label: string
  /** A whole `i-lucide-*` name (the build bundles only names written whole). */
  icon: string
}

/** WMO weather interpretation codes, as Open-Meteo sends them, grouped. */
const SKY_GROUPS: readonly { codes: readonly number[]; sky: Sky }[] = [
  { codes: [0], sky: { label: 'Clear', icon: 'i-lucide-sun' } },
  { codes: [1, 2], sky: { label: 'Partly cloudy', icon: 'i-lucide-cloud-sun' } },
  { codes: [3], sky: { label: 'Overcast', icon: 'i-lucide-cloud' } },
  { codes: [45, 48], sky: { label: 'Fog', icon: 'i-lucide-cloud-fog' } },
  { codes: [51, 53, 55, 56, 57], sky: { label: 'Drizzle', icon: 'i-lucide-cloud-drizzle' } },
  { codes: [61, 63, 65, 66, 67, 80, 81, 82], sky: { label: 'Rain', icon: 'i-lucide-cloud-rain' } },
  { codes: [71, 73, 75, 77, 85, 86], sky: { label: 'Snow', icon: 'i-lucide-cloud-snow' } },
  { codes: [95, 96, 99], sky: { label: 'Thunderstorm', icon: 'i-lucide-cloud-lightning' } },
]

export const UNKNOWN_SKY: Sky = { label: 'Sky not reported', icon: 'i-lucide-cloud-off' }

/** The sky of a WMO code; UNKNOWN_SKY for null or a code outside the table. */
export function skyFromCode(code: number | null): Sky {
  if (code === null) return UNKNOWN_SKY
  return SKY_GROUPS.find((group) => group.codes.includes(code))?.sky ?? UNKNOWN_SKY
}

/** How many forecast days the page shows. */
export const FORECAST_DAYS = 3

/**
 * The days after `today` (both as local `YYYY-MM-DD` dates), in date order, at most `count`.
 * ISO dates compare as strings.
 */
export function nextDays<T extends { date: string }>(
  days: readonly T[],
  today: string,
  count = FORECAST_DAYS,
): T[] {
  return days
    .filter((day) => day.date > today)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .slice(0, count)
}
