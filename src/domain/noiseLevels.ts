/**
 * DOMAIN — placeholder noise levels, in dB(A), by ADS-B emitter category and by common ICAO
 * type codes. They rank aircraft from quiet to loud for the relative noise field; they are not
 * measurements, not certification values, and the page says so.
 */
import type { Aircraft } from '@/domain/aircraft'

/** One row of the table shown on the page. */
export interface NoiseLevelRow {
  /** The category number or the ICAO type code. */
  key: string
  label: string
  db: number
}

/**
 * ADS-B emitter categories, as OpenSky numbers them (`extended=1`), with a placeholder level.
 * Ground vehicles, obstacles and "no information" carry no level of their own.
 */
export const CATEGORY_LEVELS: readonly NoiseLevelRow[] = [
  { key: '2', label: 'Light (< 7 t)', db: 70 },
  { key: '3', label: 'Small (7–34 t)', db: 78 },
  { key: '4', label: 'Large (34–136 t)', db: 84 },
  { key: '5', label: 'High-vortex large (B757)', db: 88 },
  { key: '6', label: 'Heavy (> 136 t)', db: 92 },
  { key: '7', label: 'High performance', db: 95 },
  { key: '8', label: 'Rotorcraft', db: 82 },
  { key: '9', label: 'Glider', db: 50 },
  { key: '10', label: 'Lighter than air', db: 55 },
  { key: '12', label: 'Ultralight', db: 65 },
  { key: '14', label: 'Drone (UAV)', db: 60 },
]

/** Common ICAO type codes at Brussels Airport, with a placeholder level. */
export const TYPE_LEVELS: readonly NoiseLevelRow[] = [
  { key: 'C172', label: 'Cessna 172', db: 68 },
  { key: 'AT76', label: 'ATR 72-600', db: 77 },
  { key: 'DH8D', label: 'Dash 8-400', db: 78 },
  { key: 'E295', label: 'Embraer E195-E2', db: 79 },
  { key: 'E190', label: 'Embraer E190', db: 81 },
  { key: 'CRJ9', label: 'CRJ-900', db: 80 },
  { key: 'A20N', label: 'Airbus A320neo', db: 81 },
  { key: 'A21N', label: 'Airbus A321neo', db: 82 },
  { key: 'B38M', label: 'Boeing 737 MAX 8', db: 82 },
  { key: 'A319', label: 'Airbus A319', db: 83 },
  { key: 'A320', label: 'Airbus A320', db: 84 },
  { key: 'B738', label: 'Boeing 737-800', db: 85 },
  { key: 'A321', label: 'Airbus A321', db: 85 },
  { key: 'A359', label: 'Airbus A350-900', db: 87 },
  { key: 'B788', label: 'Boeing 787-8', db: 88 },
  { key: 'B752', label: 'Boeing 757-200', db: 88 },
  { key: 'A332', label: 'Airbus A330-200', db: 89 },
  { key: 'A333', label: 'Airbus A330-300', db: 89 },
  { key: 'B763', label: 'Boeing 767-300', db: 89 },
  { key: 'B772', label: 'Boeing 777-200', db: 91 },
  { key: 'B77W', label: 'Boeing 777-300ER', db: 92 },
  { key: 'A306', label: 'Airbus A300-600', db: 92 },
  { key: 'B748', label: 'Boeing 747-8', db: 93 },
  { key: 'B744', label: 'Boeing 747-400', db: 96 },
]

/** The level of an aircraft we know nothing about: a mid-size airliner. */
export const UNKNOWN_AIRCRAFT_DB = 82

/** Categories that are not aircraft (surface vehicles, obstacles, reserved, space): no noise. */
const NOT_AIRCRAFT = new Set([11, 13, 15, 16, 17, 18, 19, 20])

const BY_CATEGORY = new Map(CATEGORY_LEVELS.map((row) => [Number(row.key), row.db]))
const BY_TYPE = new Map(TYPE_LEVELS.map((row) => [row.key, row.db]))

/** Where a placeholder level came from. */
export type LevelSource = 'type' | 'category' | 'default'

/**
 * The placeholder level of an aircraft: its type code first, then its emitter category, then
 * the default. `null` for what is not an aircraft (a ground vehicle, an obstacle).
 */
export function placeholderLevel(
  aircraft: Pick<Aircraft, 'typeCode' | 'category'>,
): { db: number; source: LevelSource } | null {
  const byType = aircraft.typeCode ? BY_TYPE.get(aircraft.typeCode.trim().toUpperCase()) : undefined
  if (byType !== undefined) return { db: byType, source: 'type' }
  if (aircraft.category !== null && NOT_AIRCRAFT.has(aircraft.category)) return null
  const byCategory = aircraft.category === null ? undefined : BY_CATEGORY.get(aircraft.category)
  if (byCategory !== undefined) return { db: byCategory, source: 'category' }
  return { db: UNKNOWN_AIRCRAFT_DB, source: 'default' }
}
