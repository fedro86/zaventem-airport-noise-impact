/**
 * DOMAIN — placeholder noise levels per aircraft.
 *
 * These dB(A) figures are rough, illustrative values for an aircraft passing low overhead.
 * They are NOT measurements and not certification data: they only rank aircraft against each
 * other so the noise field has something to weigh. The page says so next to the table.
 * Tested in noiseLevels.test.ts.
 */

/** One row of the placeholder table. */
export interface NoiseLevelRow {
  /** ADS-B emitter category number (OpenSky `category`) or ICAO type designator. */
  key: string
  label: string
  db: number
}

/**
 * ADS-B emitter categories as OpenSky numbers them (`states/all?extended=1`, field 17).
 * Categories that never fly (obstacles, surface vehicles) are left out: they make no noise here.
 */
export const CATEGORY_LEVELS: readonly NoiseLevelRow[] = [
  { key: '2', label: 'Light (< 7 t)', db: 70 },
  { key: '3', label: 'Small (7–34 t)', db: 78 },
  { key: '4', label: 'Large (34–136 t)', db: 85 },
  { key: '5', label: 'High-vortex large (B757)', db: 88 },
  { key: '6', label: 'Heavy (> 136 t)', db: 92 },
  { key: '7', label: 'High performance', db: 95 },
  { key: '8', label: 'Rotorcraft', db: 82 },
  { key: '9', label: 'Glider', db: 50 },
  { key: '10', label: 'Lighter than air', db: 55 },
  { key: '12', label: 'Ultralight', db: 62 },
  { key: '14', label: 'Drone (UAV)', db: 55 },
]

/** Common ICAO type designators at Brussels Airport. */
export const TYPE_LEVELS: readonly NoiseLevelRow[] = [
  { key: 'A319', label: 'Airbus A319', db: 84 },
  { key: 'A320', label: 'Airbus A320', db: 85 },
  { key: 'A20N', label: 'Airbus A320neo', db: 82 },
  { key: 'A321', label: 'Airbus A321', db: 86 },
  { key: 'A21N', label: 'Airbus A321neo', db: 83 },
  { key: 'A332', label: 'Airbus A330-200', db: 90 },
  { key: 'A333', label: 'Airbus A330-300', db: 90 },
  { key: 'A359', label: 'Airbus A350-900', db: 88 },
  { key: 'B738', label: 'Boeing 737-800', db: 86 },
  { key: 'B38M', label: 'Boeing 737 MAX 8', db: 83 },
  { key: 'B752', label: 'Boeing 757-200', db: 88 },
  { key: 'B763', label: 'Boeing 767-300', db: 90 },
  { key: 'B744', label: 'Boeing 747-400', db: 95 },
  { key: 'B748', label: 'Boeing 747-8', db: 93 },
  { key: 'B77W', label: 'Boeing 777-300ER', db: 93 },
  { key: 'B788', label: 'Boeing 787-8', db: 88 },
  { key: 'B789', label: 'Boeing 787-9', db: 89 },
  { key: 'E190', label: 'Embraer 190', db: 82 },
  { key: 'E195', label: 'Embraer 195', db: 82 },
  { key: 'CRJ9', label: 'Bombardier CRJ900', db: 81 },
  { key: 'DH8D', label: 'Dash 8-400', db: 79 },
  { key: 'AT76', label: 'ATR 72-600', db: 78 },
  { key: 'C172', label: 'Cessna 172', db: 68 },
  { key: 'EC35', label: 'Airbus H135', db: 80 },
]

/** Used when neither the type nor the category is known: a mid-size jet. */
export const DEFAULT_DB = 84

export type NoiseBasis = 'type' | 'category' | 'default'

export interface PlaceholderLevel {
  db: number
  /** Which row of the table gave the level. */
  basis: NoiseBasis
}

const byType = new Map(TYPE_LEVELS.map((row) => [row.key, row.db]))
const byCategory = new Map(CATEGORY_LEVELS.map((row) => [row.key, row.db]))

/**
 * The placeholder level of one aircraft: its ICAO type when the table knows it, else its ADS-B
 * emitter category, else DEFAULT_DB.
 */
export function placeholderLevel(aircraft: {
  typeCode?: string | null
  category?: number | null
}): PlaceholderLevel {
  const type = aircraft.typeCode?.trim().toUpperCase()
  const fromType = type ? byType.get(type) : undefined
  if (fromType !== undefined) return { db: fromType, basis: 'type' }
  const fromCategory =
    aircraft.category === null || aircraft.category === undefined
      ? undefined
      : byCategory.get(String(aircraft.category))
  if (fromCategory !== undefined) return { db: fromCategory, basis: 'category' }
  return { db: DEFAULT_DB, basis: 'default' }
}
