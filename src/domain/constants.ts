export interface GeoPoint {
  lat: number
  lon: number
}

export interface BoundingBox {
  lamin: number
  lamax: number
  lomin: number
  lomax: number
}

export interface RunwayGeometry {
  id: string
  designators: [string, string]
  headingsTrueDeg: [number, number]
  lengthM: number
  coordinates: [[number, number], [number, number]]
  primarySystem: boolean
}

export const EBBR_CENTER: GeoPoint = {
  lat: 50.9014,
  lon: 4.4844
}

export const EBBR_TIMEZONE = 'Europe/Brussels'

/**
 * Study window around Brussels Airport (EBBR / Zaventem),
 * spanning roughly ±25 km north/south and ±28 km east/west.
 */
export const STUDY_BOUNDS: BoundingBox = {
  lamin: 50.68,
  lamax: 51.12,
  lomin: 4.12,
  lomax: 4.88
}

/**
 * Approximate EBBR runway centerlines (true headings from Belgian AIP).
 * Coordinates are [lat, lon] pairs ordered from lower-numbered threshold to higher-numbered threshold.
 */
export const EBBR_RUNWAYS: RunwayGeometry[] = [
  {
    id: '07L/25R',
    designators: ['07L', '25R'],
    headingsTrueDeg: [68, 248],
    lengthM: 3638,
    coordinates: [
      [50.8973, 4.4641],
      [50.9092, 4.5125]
    ],
    primarySystem: true
  },
  {
    id: '07R/25L',
    designators: ['07R', '25L'],
    headingsTrueDeg: [68, 248],
    lengthM: 3211,
    coordinates: [
      [50.8878, 4.4800],
      [50.8982, 4.5224]
    ],
    primarySystem: true
  },
  {
    id: '01/19',
    designators: ['01', '19'],
    headingsTrueDeg: [15, 195],
    lengthM: 2987,
    coordinates: [
      [50.8855, 4.4892],
      [50.9114, 4.5008]
    ],
    primarySystem: false
  }
]

export const POLL_INTERVAL_MS = 30_000
export const DEFAULT_TIMEOUT_MS = 10_000
