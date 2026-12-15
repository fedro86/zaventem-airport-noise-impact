import type { Aircraft } from './aircraft'

/**
 * PLACEHOLDER noise levels in dB(A), loosely ordered by aircraft size and engine
 * generation. They are NOT measurements, certification values or Lmax readings:
 * they only rank aircraft so a heavy freighter weighs more than a light single in
 * the relative density field. Treat them as an editable assumption.
 */

export interface CategoryNoise {
  category: number
  label: string
  db: number | null
}

/** ADS-B emitter categories as numbered by OpenSky (`extended=1`, index 17). null = not a noise source. */
export const CATEGORY_NOISE: readonly CategoryNoise[] = [
  { category: 0, label: 'No information', db: null },
  { category: 1, label: 'No ADS-B category', db: null },
  { category: 2, label: 'Light (< 7 t)', db: 70 },
  { category: 3, label: 'Small (7–34 t)', db: 76 },
  { category: 4, label: 'Large (34–136 t)', db: 81 },
  { category: 5, label: 'High-vortex large (B757)', db: 84 },
  { category: 6, label: 'Heavy (> 136 t)', db: 87 },
  { category: 7, label: 'High performance', db: 90 },
  { category: 8, label: 'Rotorcraft', db: 80 },
  { category: 9, label: 'Glider / sailplane', db: 50 },
  { category: 10, label: 'Lighter-than-air', db: 55 },
  { category: 11, label: 'Parachutist / skydiver', db: null },
  { category: 12, label: 'Ultralight', db: 65 },
  { category: 14, label: 'Unmanned aerial vehicle', db: 60 },
  { category: 15, label: 'Space vehicle', db: null },
  { category: 16, label: 'Surface emergency vehicle', db: null },
  { category: 17, label: 'Surface service vehicle', db: null },
  { category: 18, label: 'Point obstacle', db: null },
  { category: 19, label: 'Cluster obstacle', db: null },
  { category: 20, label: 'Line obstacle', db: null }
]

/** Common ICAO type designators seen at EBBR. Placeholder dB(A), not measured. */
export const TYPE_NOISE: Readonly<Record<string, number>> = {
  C172: 68,
  PC12: 72,
  AT72: 74,
  AT76: 74,
  DH8D: 75,
  E75L: 77,
  E190: 78,
  E195: 78,
  E290: 76,
  E295: 76,
  CRJ9: 78,
  BCS1: 76,
  BCS3: 77,
  A319: 80,
  A320: 81,
  A321: 82,
  A19N: 77,
  A20N: 77,
  A21N: 79,
  B734: 82,
  B737: 81,
  B738: 82,
  B739: 82,
  B38M: 79,
  B39M: 79,
  B752: 84,
  B763: 86,
  A332: 85,
  A333: 85,
  A339: 83,
  A359: 83,
  A306: 88,
  B788: 83,
  B789: 83,
  B772: 87,
  B77W: 88,
  B77L: 88,
  B744: 91,
  B748: 89,
  MD11: 90,
  A124: 92
}

/** Used when neither the type nor the category gives a level (most live traffic is airliners). */
export const DEFAULT_DB = 80

export type NoiseSourceKind = 'type' | 'category' | 'default' | 'excluded'

export interface NoiseEstimate {
  db: number | null
  source: NoiseSourceKind
}

const CATEGORY_LOOKUP = new Map(CATEGORY_NOISE.map(entry => [entry.category, entry]))

/** Pick a placeholder dB(A) level: ICAO type first, then emitter category, then a default. */
export function estimateNoise(aircraft: Pick<Aircraft, 'typeCode' | 'category'>): NoiseEstimate {
  const type = aircraft.typeCode?.trim().toUpperCase()
  if (type && TYPE_NOISE[type] !== undefined) {
    return { db: TYPE_NOISE[type], source: 'type' }
  }
  if (aircraft.category !== null) {
    const entry = CATEGORY_LOOKUP.get(aircraft.category)
    if (entry) {
      if (entry.db !== null) return { db: entry.db, source: 'category' }
      // 0 and 1 mean "unknown", not "silent": fall back to the default.
      if (entry.category <= 1) return { db: DEFAULT_DB, source: 'default' }
      return { db: null, source: 'excluded' }
    }
  }
  return { db: DEFAULT_DB, source: 'default' }
}
