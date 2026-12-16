/**
 * DOMAIN — weather rules: wind speeds in knots whatever unit the API answers in, the sky in
 * words from a WMO weather code, compass points, and which forecast days are "the next three
 * local days, not including today".
 */

/** The current wind and sky at the airport, speeds in knots; any field may be unknown. */
export interface CurrentWind {
  /** Local observation time, `YYYY-MM-DDTHH:MM`. */
  time: string
  /** Where the wind comes from, degrees true. */
  directionDeg: number | null
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
}

export interface DayForecast {
  /** Local date, `YYYY-MM-DD`. */
  date: string
  /** Dominant direction the wind comes from, degrees true. */
  directionDeg: number | null
  /** The day's highest mean wind. */
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
  precipitationMm: number | null
}

export interface Weather {
  current: CurrentWind | null
  /** The next local days after today, at most three. */
  days: DayForecast[]
}

/** Knots per unit of each wind speed unit Open-Meteo can answer in. */
export const KNOTS_PER: Record<string, number> = {
  'km/h': 1 / 1.852,
  'm/s': 3600 / 1852,
  mph: 1609.344 / 1852,
  kn: 1,
  kt: 1,
}

/** A speed in knots, from a value in `unit`; null for an unknown unit or a non-number. */
export function toKnots(value: number, unit: string): number | null {
  const factor = KNOTS_PER[unit.trim().toLowerCase()]
  if (factor === undefined || !Number.isFinite(value)) return null
  return value * factor
}

/** The sky, in words, with an icon. */
export interface Sky {
  label: string
  icon: string
}

/** WMO weather interpretation codes (as Open-Meteo sends them), grouped. */
const SKY_BY_CODE: Record<number, Sky> = {
  0: { label: 'Clear', icon: 'i-lucide-sun' },
  1: { label: 'Mostly clear', icon: 'i-lucide-cloud-sun' },
  2: { label: 'Partly cloudy', icon: 'i-lucide-cloud-sun' },
  3: { label: 'Overcast', icon: 'i-lucide-cloud' },
  45: { label: 'Fog', icon: 'i-lucide-cloud-fog' },
  48: { label: 'Freezing fog', icon: 'i-lucide-cloud-fog' },
  51: { label: 'Light drizzle', icon: 'i-lucide-cloud-drizzle' },
  53: { label: 'Drizzle', icon: 'i-lucide-cloud-drizzle' },
  55: { label: 'Dense drizzle', icon: 'i-lucide-cloud-drizzle' },
  56: { label: 'Freezing drizzle', icon: 'i-lucide-cloud-drizzle' },
  57: { label: 'Freezing drizzle', icon: 'i-lucide-cloud-drizzle' },
  61: { label: 'Light rain', icon: 'i-lucide-cloud-rain' },
  63: { label: 'Rain', icon: 'i-lucide-cloud-rain' },
  65: { label: 'Heavy rain', icon: 'i-lucide-cloud-rain' },
  66: { label: 'Freezing rain', icon: 'i-lucide-cloud-rain' },
  67: { label: 'Freezing rain', icon: 'i-lucide-cloud-rain' },
  71: { label: 'Light snow', icon: 'i-lucide-cloud-snow' },
  73: { label: 'Snow', icon: 'i-lucide-cloud-snow' },
  75: { label: 'Heavy snow', icon: 'i-lucide-cloud-snow' },
  77: { label: 'Snow grains', icon: 'i-lucide-cloud-snow' },
  80: { label: 'Rain showers', icon: 'i-lucide-cloud-rain' },
  81: { label: 'Rain showers', icon: 'i-lucide-cloud-rain' },
  82: { label: 'Violent showers', icon: 'i-lucide-cloud-rain' },
  85: { label: 'Snow showers', icon: 'i-lucide-cloud-snow' },
  86: { label: 'Snow showers', icon: 'i-lucide-cloud-snow' },
  95: { label: 'Thunderstorm', icon: 'i-lucide-cloud-lightning' },
  96: { label: 'Thunderstorm, hail', icon: 'i-lucide-cloud-lightning' },
  99: { label: 'Thunderstorm, hail', icon: 'i-lucide-cloud-lightning' },
}

const UNKNOWN_SKY: Sky = { label: 'Sky not reported', icon: 'i-lucide-cloud-off' }

/** The sky for a WMO code; "not reported" for null or a code outside the table. */
export function skyFromCode(code: number | null): Sky {
  return (code !== null && SKY_BY_CODE[code]) || UNKNOWN_SKY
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

/** The nearest of the 16 compass points for a direction in degrees (any turn count). */
export function compassPoint(deg: number): CompassPoint {
  const turn = ((deg % 360) + 360) % 360
  return POINTS[Math.round(turn / 22.5) % 16]!
}

/** The local date (YYYY-MM-DD) of a local ISO time such as `2026-12-16T22:45`. */
export function localDate(isoTime: string): string {
  return isoTime.slice(0, 10)
}

/**
 * The indexes of the first `count` days strictly after `today` (all YYYY-MM-DD, local), in
 * their order in `dates`. Today itself never counts.
 */
export function nextDayIndexes(dates: readonly string[], today: string, count = 3): number[] {
  const indexes: number[] = []
  dates.forEach((date, i) => {
    if (date > today && indexes.length < count) indexes.push(i)
  })
  return indexes
}
