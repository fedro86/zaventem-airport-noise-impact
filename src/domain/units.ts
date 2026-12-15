/**
 * Pure unit conversions for aviation wind, speed, altitude and compass bearings.
 */

const KMH_PER_KNOT = 1.852
const MS_PER_KNOT = 0.514444
const MPH_PER_KNOT = 1.150779
const FEET_PER_METER = 3.28084

export type WindSpeedUnit = 'kn' | 'km/h' | 'm/s' | 'mp/h' | string

export function kmhToKnots(kmh: number): number {
  return kmh / KMH_PER_KNOT
}

export function msToKnots(ms: number): number {
  return ms / MS_PER_KNOT
}

export function mphToKnots(mph: number): number {
  return mph / MPH_PER_KNOT
}

/**
 * Converts a wind speed reported in Open-Meteo's unit string into knots.
 * Unknown or already-knot units are returned unchanged.
 */
export function toKnots(value: number, unit: WindSpeedUnit | undefined | null): number {
  if (!Number.isFinite(value)) return 0
  const normalized = (unit ?? 'kn').trim().toLowerCase()
  if (normalized === 'kn' || normalized === 'kt' || normalized === 'knots') return value
  if (normalized === 'km/h' || normalized === 'kmh' || normalized === 'kph') {
    return kmhToKnots(value)
  }
  if (normalized === 'm/s' || normalized === 'ms') return msToKnots(value)
  if (normalized === 'mp/h' || normalized === 'mph') return mphToKnots(value)
  return value
}

export function metersToFeet(meters: number): number {
  return meters * FEET_PER_METER
}

export function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360
}

const CARDINALS = [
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

export function degreesToCardinal(deg: number): string {
  const normalized = normalizeDegrees(deg)
  const index = Math.round(normalized / 22.5) % 16
  return CARDINALS[index] ?? 'N'
}

export function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}
