/**
 * DOMAIN — placeholder noise levels and the kernel weight of one aircraft.
 *
 * The levels are PLACEHOLDERS, not measurements: rough, ordered guesses per ADS-B emitter
 * category and for a few common ICAO type codes, so a heavy jet weighs more than a light
 * aircraft. They are not certified levels and say nothing about a real flight.
 */

/** Level of an aircraft whose category and type are unknown. */
export const UNKNOWN_DB = 80

export interface CategoryLevel {
  /** ADS-B emitter category as OpenSky numbers it (`category`, 0 to 20). */
  category: number
  label: string
  db: number
}

/** Placeholder level per ADS-B emitter category (OpenSky numbering). Unlisted: unknown. */
export const CATEGORY_LEVELS: CategoryLevel[] = [
  { category: 2, label: 'Light (< 7 t)', db: 70 },
  { category: 3, label: 'Small (7–34 t)', db: 78 },
  { category: 4, label: 'Large (34–136 t)', db: 84 },
  { category: 5, label: 'High-vortex large (B757)', db: 86 },
  { category: 6, label: 'Heavy (> 136 t)', db: 90 },
  { category: 7, label: 'High performance', db: 92 },
  { category: 8, label: 'Rotorcraft', db: 80 },
  { category: 9, label: 'Glider', db: 50 },
  { category: 10, label: 'Lighter than air', db: 55 },
  { category: 12, label: 'Ultralight', db: 65 },
  { category: 14, label: 'Drone (UAV)', db: 60 },
]

export interface TypeLevel {
  /** ICAO aircraft type designator. */
  typeCode: string
  label: string
  db: number
}

/** Placeholder level for common ICAO type codes at Brussels; it wins over the category. */
export const TYPE_LEVELS: TypeLevel[] = [
  { typeCode: 'B744', label: 'Boeing 747-400', db: 94 },
  { typeCode: 'B748', label: 'Boeing 747-8', db: 92 },
  { typeCode: 'B77W', label: 'Boeing 777-300ER', db: 91 },
  { typeCode: 'A333', label: 'Airbus A330-300', db: 89 },
  { typeCode: 'A359', label: 'Airbus A350-900', db: 87 },
  { typeCode: 'B788', label: 'Boeing 787-8', db: 86 },
  { typeCode: 'B738', label: 'Boeing 737-800', db: 85 },
  { typeCode: 'A320', label: 'Airbus A320', db: 84 },
  { typeCode: 'A321', label: 'Airbus A321', db: 85 },
  { typeCode: 'A20N', label: 'Airbus A320neo', db: 81 },
  { typeCode: 'BCS3', label: 'Airbus A220-300', db: 80 },
  { typeCode: 'E190', label: 'Embraer 190', db: 82 },
  { typeCode: 'AT76', label: 'ATR 72-600', db: 77 },
  { typeCode: 'C172', label: 'Cessna 172', db: 68 },
]

export type LevelSource = 'type' | 'category' | 'unknown'

export interface NoiseLevel {
  db: number
  source: LevelSource
}

/** The placeholder level of an aircraft: its type code first, then its category, else unknown. */
export function noiseLevel(aircraft: {
  typeCode?: string | null
  category?: number | null
}): NoiseLevel {
  const code = aircraft.typeCode?.trim().toUpperCase()
  const byType = code ? TYPE_LEVELS.find((t) => t.typeCode === code) : undefined
  if (byType) return { db: byType.db, source: 'type' }
  const byCategory = CATEGORY_LEVELS.find((c) => c.category === aircraft.category)
  if (byCategory) return { db: byCategory.db, source: 'category' }
  return { db: UNKNOWN_DB, source: 'unknown' }
}

/** A level that weighs exactly 1 at ground level. */
export const REFERENCE_DB = 85
/** Altitude at which the weight has fallen to half of its ground value. */
export const HALF_WEIGHT_ALTITUDE_M = 900

/**
 * How much one aircraft at `altitudeM` weighs in the field: it rises with its level (+6 dB
 * doubles it, as a sound pressure does) and falls with altitude (an inverse-square shape that
 * halves at HALF_WEIGHT_ALTITUDE_M). An altitude below ground or unknown counts as ground.
 */
export function kernelWeight(db: number, altitudeM: number | null): number {
  const altitude = Math.max(0, altitudeM ?? 0)
  const loudness = 10 ** ((db - REFERENCE_DB) / 20)
  return loudness / (1 + (altitude / HALF_WEIGHT_ALTITUDE_M) ** 2)
}
