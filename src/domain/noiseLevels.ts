/**
 * DOMAIN — placeholder noise levels, in dB(A), by ICAO type code and by ADS-B emitter category.
 * They rank aircraft for the relative noise field; they are NOT measurements, and the page says
 * so. A known type code wins over the category; anything unknown gets `UNKNOWN_DB`.
 */

/** Level for an aircraft we know nothing about: a mid-size jet. */
export const UNKNOWN_DB = 82

export interface NoiseRow {
  /** What the row matches: a type code (A320) or a category label (Heavy). */
  key: string
  label: string
  db: number
}

/** ADS-B emitter categories, OpenSky numbering (states/all `category`, extended=1). */
export const CATEGORY_LEVELS: Readonly<Record<number, NoiseRow>> = {
  2: { key: '2', label: 'Light (< 7 t)', db: 70 },
  3: { key: '3', label: 'Small (7–34 t)', db: 78 },
  4: { key: '4', label: 'Large (34–136 t)', db: 85 },
  5: { key: '5', label: 'High-vortex large (B757)', db: 87 },
  6: { key: '6', label: 'Heavy (> 136 t)', db: 92 },
  7: { key: '7', label: 'High performance', db: 90 },
  8: { key: '8', label: 'Rotorcraft', db: 82 },
  9: { key: '9', label: 'Glider', db: 50 },
  10: { key: '10', label: 'Lighter than air', db: 55 },
  12: { key: '12', label: 'Ultralight', db: 65 },
  14: { key: '14', label: 'Drone (UAV)', db: 60 },
  16: { key: '16', label: 'Emergency vehicle', db: 68 },
  17: { key: '17', label: 'Service vehicle', db: 65 },
}

/** Common types at EBBR. */
export const TYPE_LEVELS: Readonly<Record<string, NoiseRow>> = Object.fromEntries(
  (
    [
      ['A319', 'Airbus A319', 84],
      ['A320', 'Airbus A320', 85],
      ['A20N', 'Airbus A320neo', 82],
      ['A321', 'Airbus A321', 86],
      ['A21N', 'Airbus A321neo', 83],
      ['A332', 'Airbus A330-200', 90],
      ['A333', 'Airbus A330-300', 90],
      ['A359', 'Airbus A350-900', 88],
      ['B738', 'Boeing 737-800', 86],
      ['B38M', 'Boeing 737 MAX 8', 83],
      ['B744', 'Boeing 747-400', 95],
      ['B748', 'Boeing 747-8', 92],
      ['B763', 'Boeing 767-300', 90],
      ['B77W', 'Boeing 777-300ER', 92],
      ['B788', 'Boeing 787-8', 88],
      ['MD11', 'McDonnell Douglas MD-11', 94],
      ['E190', 'Embraer E190', 82],
      ['E195', 'Embraer E195', 82],
      ['CRJ9', 'Bombardier CRJ900', 81],
      ['DH8D', 'Dash 8-400', 79],
      ['AT76', 'ATR 72-600', 78],
      ['C172', 'Cessna 172', 68],
    ] as const
  ).map(([key, label, db]) => [key, { key, label, db }]),
)

/** The placeholder level of an aircraft: its type code if known, else its category. */
export function noiseLevelDb(typeCode: string | null, category: number | null): number {
  const byType = typeCode ? TYPE_LEVELS[typeCode.trim().toUpperCase()] : undefined
  if (byType) return byType.db
  const byCategory = category === null ? undefined : CATEGORY_LEVELS[category]
  return byCategory?.db ?? UNKNOWN_DB
}
