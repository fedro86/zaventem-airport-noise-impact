/**
 * DOMAIN — wind and sky, as the dashboard shows them. Pure functions, no Vue, no I/O.
 * Speeds are always knots here; the Open-Meteo client converts whatever unit it receives.
 */
import type { RunwayHint } from '@/domain/runway'

export interface Sky {
  label: string
  /** Lucide icon name. */
  icon: string
}

export interface CurrentWind {
  /** Local time of the observation/model step, as sent ("2026-12-15T23:00"). */
  time: string
  /** Degrees the wind comes FROM; null when missing. */
  directionDeg: number | null
  speedKt: number | null
  gustKt: number | null
  sky: Sky | null
  runway: RunwayHint | null
}

export interface DayForecast {
  /** Local date, YYYY-MM-DD. */
  date: string
  dominantDirectionDeg: number | null
  maxSpeedKt: number | null
  maxGustKt: number | null
  sky: Sky | null
  precipitationMm: number | null
  runway: RunwayHint | null
}

export interface WeatherReport {
  current: CurrentWind | null
  days: DayForecast[]
}

const KT_PER: Record<string, number> = {
  kn: 1,
  kt: 1,
  kts: 1,
  'km/h': 1 / 1.852,
  kmh: 1 / 1.852,
  'm/s': 3600 / 1852,
  ms: 3600 / 1852,
  mph: 1609.344 / 1852,
}

/** Converts a speed in `unit` (Open-Meteo unit labels) to knots; null if unknown or not a number. */
export function toKnots(value: unknown, unit: string | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  const factor = KT_PER[(unit ?? 'kn').trim().toLowerCase()]
  if (factor === undefined) return null
  return Math.round(value * factor * 10) / 10
}

/** WMO weather interpretation codes (as used by Open-Meteo) grouped into a few sky labels. */
export function skyFromCode(code: unknown): Sky | null {
  if (typeof code !== 'number' || !Number.isFinite(code)) return null
  if (code === 0) return { label: 'Clear', icon: 'i-lucide-sun' }
  if (code === 1 || code === 2) return { label: 'Partly cloudy', icon: 'i-lucide-cloud-sun' }
  if (code === 3) return { label: 'Overcast', icon: 'i-lucide-cloud' }
  if (code === 45 || code === 48) return { label: 'Fog', icon: 'i-lucide-cloud-fog' }
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: 'i-lucide-cloud-drizzle' }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    return { label: 'Rain', icon: 'i-lucide-cloud-rain' }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return { label: 'Snow', icon: 'i-lucide-cloud-snow' }
  if (code >= 95 && code <= 99) return { label: 'Thunderstorm', icon: 'i-lucide-cloud-lightning' }
  return null
}

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

/** 210 → "SW". */
export function compassPoint(deg: number | null): string {
  if (deg === null || !Number.isFinite(deg)) return '—'
  return POINTS[Math.round((((deg % 360) + 360) % 360) / 45) % 8]!
}
