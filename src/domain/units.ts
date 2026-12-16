/**
 * DOMAIN — unit conversion. The app speaks knots for wind and aircraft speed, feet for altitude
 * (as pilots and controllers do); APIs answer in whatever unit they were asked or chose.
 */

/** Speed units Open-Meteo and OpenSky may answer with. */
export type SpeedUnit = 'kn' | 'kmh' | 'ms' | 'mph'

export const KMH_PER_KT = 1.852
export const MS_PER_KT = 1852 / 3600
export const MPH_PER_KT = 1.852 / 1.609344
export const FT_PER_M = 1 / 0.3048

const PER_KT: Record<SpeedUnit, number> = {
  kn: 1,
  kmh: KMH_PER_KT,
  ms: MS_PER_KT,
  mph: MPH_PER_KT,
}

/** `value` in `unit`, in knots. */
export function toKnots(value: number, unit: SpeedUnit): number {
  return value / PER_KT[unit]
}

/** Reads a unit as an API writes it ("km/h", "kn", "m/s", "mp/h"); undefined if unknown. */
export function speedUnit(text: string): SpeedUnit | undefined {
  const compact = text.trim().toLowerCase().replace(/\s+/g, '')
  if (['kn', 'kt', 'kts', 'knots'].includes(compact)) return 'kn'
  if (['km/h', 'kmh', 'kph'].includes(compact)) return 'kmh'
  if (['m/s', 'ms'].includes(compact)) return 'ms'
  if (['mph', 'mp/h'].includes(compact)) return 'mph'
  return undefined
}

/** Metres to feet. */
export function metresToFeet(metres: number): number {
  return metres * FT_PER_M
}
