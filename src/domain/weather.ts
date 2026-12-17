/**
 * DOMAIN — weather rules: unit conversion to knots, compass points, the dominant wind of a day,
 * the sky from a WMO weather code, and which local days make up the forecast.
 */
import { FORECAST_DAYS } from '@/domain/airport'

/** Knots in one metre per second. */
export const KT_PER_MPS = 1.943844

/** Metres per second to knots. */
export function mpsToKt(mps: number): number {
  return mps * KT_PER_MPS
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

/** A direction in degrees to the nearest of 16 compass points. */
export function compassPoint(deg: number): CompassPoint {
  const normal = ((deg % 360) + 360) % 360
  return POINTS[Math.round(normal / 22.5) % 16]!
}

export interface WindSample {
  /** Where the wind comes from, degrees true. */
  directionDeg: number
  speedKt: number
}

/**
 * The dominant wind over a set of hourly samples: the direction of the vector mean (so 350° and
 * 10° average to north, not south) and the mean speed. Null when there is no sample.
 */
export function dominantWind(samples: readonly WindSample[]): WindSample | null {
  if (samples.length === 0) return null
  let u = 0
  let v = 0
  let speed = 0
  for (const sample of samples) {
    const rad = (sample.directionDeg * Math.PI) / 180
    u += sample.speedKt * Math.sin(rad)
    v += sample.speedKt * Math.cos(rad)
    speed += sample.speedKt
  }
  const meanSpeed = speed / samples.length
  if (Math.hypot(u, v) < 1e-9)
    return { directionDeg: samples[0]!.directionDeg % 360, speedKt: meanSpeed }
  const directionDeg = ((((Math.atan2(u, v) * 180) / Math.PI) % 360) + 360) % 360
  return { directionDeg, speedKt: meanSpeed }
}

export type SkyKind =
  'clear' | 'partly' | 'overcast' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'

/** The sky for a WMO weather code (as Open-Meteo gives it); null for an unknown code. */
export function skyFromCode(code: number): { kind: SkyKind; label: string } | null {
  if (code === 0) return { kind: 'clear', label: 'Clear' }
  if (code === 1) return { kind: 'partly', label: 'Mainly clear' }
  if (code === 2) return { kind: 'partly', label: 'Partly cloudy' }
  if (code === 3) return { kind: 'overcast', label: 'Overcast' }
  if (code === 45 || code === 48) return { kind: 'fog', label: 'Fog' }
  if (code >= 51 && code <= 57) return { kind: 'drizzle', label: 'Drizzle' }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    return { kind: 'rain', label: code >= 80 ? 'Rain showers' : 'Rain' }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return { kind: 'snow', label: 'Snow' }
  if (code >= 95 && code <= 99) return { kind: 'storm', label: 'Thunderstorm' }
  return null
}

/**
 * The forecast's days: the first FORECAST_DAYS local dates (YYYY-MM-DD) after `today`, in order,
 * each once. Dates are compared as strings, which orders ISO dates correctly.
 */
export function forecastDates(
  dates: readonly string[],
  today: string,
  count = FORECAST_DAYS,
): string[] {
  return [...new Set(dates)]
    .filter((date) => date > today)
    .sort()
    .slice(0, count)
}
