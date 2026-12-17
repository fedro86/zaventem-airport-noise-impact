/**
 * DOMAIN — unit conversions. The app speaks knots, feet and feet per minute (aviation's units);
 * the APIs answer in metres, m/s or whatever unit they were asked for.
 */

export const KMH_PER_KT = 1.852
export const MPS_PER_KT = KMH_PER_KT / 3.6
export const MPH_PER_KT = KMH_PER_KT / 1.609344
export const M_PER_FT = 0.3048

/** The wind-speed units Open-Meteo can answer with (`wind_speed_unit`). */
export type SpeedUnit = 'kn' | 'km/h' | 'm/s' | 'mph'

const PER_KT: Record<SpeedUnit, number> = {
  kn: 1,
  'km/h': KMH_PER_KT,
  'm/s': MPS_PER_KT,
  mph: MPH_PER_KT,
}

export function isSpeedUnit(unit: unknown): unit is SpeedUnit {
  return typeof unit === 'string' && unit in PER_KT
}

/** A speed in `unit`, in knots. */
export function toKnots(value: number, unit: SpeedUnit): number {
  return value / PER_KT[unit]
}

export function metresToFeet(metres: number): number {
  return metres / M_PER_FT
}

/** m/s to feet per minute (a vertical rate). */
export function mpsToFpm(mps: number): number {
  return (mps / M_PER_FT) * 60
}
