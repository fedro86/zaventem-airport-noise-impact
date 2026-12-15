/**
 * Placeholder noise reference table mapping ADS-B emitter categories and common ICAO aircraft
 * type codes to illustrative dB(A) source levels.
 *
 * IMPORTANT: These values are placeholder modelling parameters, NOT certified acoustic
 * measurements or regulatory EPNdB / Lden values.
 */
import type { NoiseEstimate, NoiseTableEntry } from './types'

export const PLACEHOLDER_DB_DISCLAIMER =
  'Placeholder dB(A) values for relative weighting only — not acoustic measurements.'

export const RELATIVE_FIELD_DISCLAIMER =
  'Relative Gaussian kernel density field — not a regulatory noise contour.'

export const DEFAULT_PLACEHOLDER_DBA = 82

/**
 * OpenSky / ICAO Doc 9871 ADS-B emitter categories (0–20) mapped to placeholder dB(A) levels.
 */
export const EMITTER_CATEGORY_NOISE: Record<number, { label: string; dbA: number }> = {
  0: { label: 'No ADS-B category', dbA: 82 },
  1: { label: 'No emitter info', dbA: 82 },
  2: { label: 'Light (< 15,500 lb)', dbA: 72 },
  3: { label: 'Small (15.5k–75k lb)', dbA: 78 },
  4: { label: 'Large (75k–300k lb)', dbA: 86 },
  5: { label: 'High vortex large (B757)', dbA: 89 },
  6: { label: 'Heavy (> 300,000 lb)', dbA: 93 },
  7: { label: 'High performance (> 5g)', dbA: 96 },
  8: { label: 'Rotorcraft', dbA: 84 },
  9: { label: 'Glider / sailplane', dbA: 55 },
  10: { label: 'Lighter-than-air', dbA: 60 },
  14: { label: 'UAV / drone', dbA: 64 },
}

/**
 * Common ICAO aircraft type codes seen around Brussels Airport (EBBR) mapped to placeholder dB(A).
 */
export const ICAO_TYPE_NOISE: Record<string, { label: string; dbA: number }> = {
  A20N: { label: 'Airbus A320neo', dbA: 82 },
  A21N: { label: 'Airbus A321neo', dbA: 84 },
  A319: { label: 'Airbus A319', dbA: 84 },
  A320: { label: 'Airbus A320', dbA: 85 },
  A321: { label: 'Airbus A321', dbA: 87 },
  A332: { label: 'Airbus A330-200', dbA: 91 },
  A333: { label: 'Airbus A330-300', dbA: 92 },
  A359: { label: 'Airbus A350-900', dbA: 89 },
  A388: { label: 'Airbus A380-800', dbA: 94 },
  B38M: { label: 'Boeing 737 MAX 8', dbA: 83 },
  B737: { label: 'Boeing 737-700', dbA: 85 },
  B738: { label: 'Boeing 737-800', dbA: 87 },
  B744: { label: 'Boeing 747-400F', dbA: 96 },
  B748: { label: 'Boeing 747-8F', dbA: 94 },
  B752: { label: 'Boeing 757-200', dbA: 89 },
  B763: { label: 'Boeing 767-300F', dbA: 92 },
  B77L: { label: 'Boeing 777F', dbA: 93 },
  B77W: { label: 'Boeing 777-300ER', dbA: 94 },
  B788: { label: 'Boeing 787-8', dbA: 88 },
  B789: { label: 'Boeing 787-9', dbA: 89 },
  E190: { label: 'Embraer E190', dbA: 80 },
  E195: { label: 'Embraer E195', dbA: 81 },
  CRJ9: { label: 'CRJ-900', dbA: 81 },
  DH8D: { label: 'Dash 8 Q400', dbA: 78 },
  AT76: { label: 'ATR 72-600', dbA: 77 },
  C56X: { label: 'Citation Excel', dbA: 79 },
  C172: { label: 'Cessna 172', dbA: 70 },
}

/**
 * Curated compact reference rows displayed in the dashboard's noise model table.
 */
export const NOISE_REFERENCE_ROWS: NoiseTableEntry[] = [
  { key: 'Cat 6', kind: 'category', label: 'Heavy (> 300k lb)', placeholderDbA: 93 },
  { key: 'Cat 5', kind: 'category', label: 'High vortex large', placeholderDbA: 89 },
  { key: 'Cat 4', kind: 'category', label: 'Large (75k–300k lb)', placeholderDbA: 86 },
  { key: 'Cat 3', kind: 'category', label: 'Small (15.5k–75k lb)', placeholderDbA: 78 },
  { key: 'Cat 2', kind: 'category', label: 'Light (< 15.5k lb)', placeholderDbA: 72 },
  { key: 'Cat 8', kind: 'category', label: 'Rotorcraft', placeholderDbA: 84 },
  { key: 'B744 / B77W', kind: 'type', label: 'Widebody freighter / 777-300ER', placeholderDbA: 95 },
  { key: 'A333 / B763', kind: 'type', label: 'A330-300 / B767-300F', placeholderDbA: 92 },
  { key: 'A359 / B789', kind: 'type', label: 'A350-900 / B787-9', placeholderDbA: 89 },
  { key: 'B738 / A321', kind: 'type', label: 'B737-800 / A321', placeholderDbA: 87 },
  { key: 'A320 / A20N', kind: 'type', label: 'A320 / A320neo', placeholderDbA: 84 },
  { key: 'E190 / DH8D', kind: 'type', label: 'Regional jet / turboprop', placeholderDbA: 79 },
]

/**
 * Resolves a placeholder dB(A) estimate from an optional ICAO type code and ADS-B emitter category.
 * ICAO type code takes precedence when recognized; otherwise falls back to emitter category,
 * then to the neutral default.
 */
export function estimateAircraftNoise(input: {
  typeCode?: string | null
  category?: number | null
}): NoiseEstimate {
  const normalizedType = input.typeCode?.trim().toUpperCase()
  if (normalizedType && normalizedType in ICAO_TYPE_NOISE) {
    const entry = ICAO_TYPE_NOISE[normalizedType]!
    return {
      dbA: entry.dbA,
      source: 'type',
      matchedKey: normalizedType,
      label: entry.label,
    }
  }

  if (typeof input.category === 'number' && input.category in EMITTER_CATEGORY_NOISE) {
    const entry = EMITTER_CATEGORY_NOISE[input.category]!
    return {
      dbA: entry.dbA,
      source: 'category',
      matchedKey: `Cat ${input.category}`,
      label: entry.label,
    }
  }

  return {
    dbA: DEFAULT_PLACEHOLDER_DBA,
    source: 'fallback',
    matchedKey: 'Default',
    label: 'Unclassified aircraft',
  }
}
