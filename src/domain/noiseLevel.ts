/**
 * DOMAIN — placeholder noise levels: an ADS-B emitter category or an ICAO type code mapped to a
 * dB(A) figure. These are NOT measurements: rough, ordered placeholders, so that a heavy jet
 * weighs more than a turboprop in the relative field. The page says so wherever it shows them.
 */

/** The level of an aircraft known by neither its type nor its category. */
export const UNKNOWN_DB = 82

export interface NoiseRow {
  /** The code as the source gives it: an ICAO type designator, or an ADS-B category number. */
  code: string
  label: string
  db: number
}

/**
 * ADS-B emitter categories, as OpenSky numbers them in `states/all` (extended=1). Categories
 * without an aircraft (surface vehicles, obstacles, "no information") are left out: unknown.
 */
export const CATEGORY_LEVELS: readonly NoiseRow[] = [
  { code: '2', label: 'Light (< 7 t)', db: 70 },
  { code: '3', label: 'Small (7–34 t)', db: 78 },
  { code: '4', label: 'Large (34–136 t)', db: 85 },
  { code: '5', label: 'High-vortex large (B757)', db: 88 },
  { code: '6', label: 'Heavy (> 136 t)', db: 92 },
  { code: '7', label: 'High performance', db: 90 },
  { code: '8', label: 'Rotorcraft', db: 80 },
  { code: '9', label: 'Glider', db: 60 },
  { code: '10', label: 'Lighter than air', db: 62 },
  { code: '12', label: 'Ultralight', db: 66 },
  { code: '14', label: 'Drone (UAV)', db: 60 },
]

/** Common ICAO type designators at EBBR. Matched before the category when known. */
export const TYPE_LEVELS: readonly NoiseRow[] = [
  { code: 'C172', label: 'Cessna 172', db: 68 },
  { code: 'PC12', label: 'Pilatus PC-12', db: 72 },
  { code: 'AT76', label: 'ATR 72-600', db: 77 },
  { code: 'DH8D', label: 'Dash 8-400', db: 78 },
  { code: 'CRJ9', label: 'CRJ-900', db: 80 },
  { code: 'E190', label: 'Embraer 190', db: 81 },
  { code: 'E195', label: 'Embraer 195', db: 81 },
  { code: 'A20N', label: 'A320neo', db: 82 },
  { code: 'A21N', label: 'A321neo', db: 83 },
  { code: 'B38M', label: '737 MAX 8', db: 83 },
  { code: 'A319', label: 'A319', db: 83 },
  { code: 'A320', label: 'A320', db: 84 },
  { code: 'B738', label: '737-800', db: 85 },
  { code: 'A321', label: 'A321', db: 85 },
  { code: 'B788', label: '787-8', db: 87 },
  { code: 'B789', label: '787-9', db: 87 },
  { code: 'A359', label: 'A350-900', db: 87 },
  { code: 'A333', label: 'A330-300', db: 89 },
  { code: 'B763', label: '767-300 (freighter)', db: 90 },
  { code: 'B77W', label: '777-300ER', db: 91 },
  { code: 'B748', label: '747-8 (freighter)', db: 93 },
  { code: 'B744', label: '747-400 (freighter)', db: 94 },
]

const BY_TYPE = new Map(TYPE_LEVELS.map((row) => [row.code, row]))
const BY_CATEGORY = new Map(CATEGORY_LEVELS.map((row) => [row.code, row]))

export type LevelSource = 'type' | 'category' | 'unknown'

/**
 * The placeholder level of one aircraft: its type code if the table knows it, else its emitter
 * category, else UNKNOWN_DB. Type codes are matched without regard to case or spaces.
 */
export function noiseLevelDb(aircraft: { typeCode?: string | null; category?: number | null }): {
  db: number
  source: LevelSource
} {
  const type = aircraft.typeCode ? BY_TYPE.get(aircraft.typeCode.trim().toUpperCase()) : undefined
  if (type) return { db: type.db, source: 'type' }
  const category =
    aircraft.category === null || aircraft.category === undefined
      ? undefined
      : BY_CATEGORY.get(String(aircraft.category))
  if (category) return { db: category.db, source: 'category' }
  return { db: UNKNOWN_DB, source: 'unknown' }
}
