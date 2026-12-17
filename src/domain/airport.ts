/**
 * DOMAIN — facts of the product's world, each written once (AGENTS.md > Supporting folders):
 * Brussels Airport (EBBR / Zaventem), its runways, the study window around it and the outlines
 * drawn as reference edges on the map. Constants only: no rules here.
 */

/** Brussels Airport (EBBR), the aerodrome reference point. */
export const EBBR = { code: 'EBBR', name: 'Brussels Airport', lat: 50.9014, lon: 4.4844 } as const

/** The map's starting zoom, centred on EBBR. */
export const MAP_ZOOM = 11

/** The time zone the airport's days are counted in. */
export const AIRPORT_TIME_ZONE = 'Europe/Brussels'

/**
 * The study window: the box of airspace queried for aircraft and covered by the noise field.
 * About 60 km east-west and 55 km north-south around EBBR.
 */
export const STUDY_WINDOW = { south: 50.65, west: 4.05, north: 51.15, east: 4.95 } as const

export type RunwayId = '25' | '07' | '01' | '19'

export interface Runway {
  id: RunwayId
  /** The heading flown along the runway, true degrees (rounded: it is used for wind components). */
  headingDeg: number
  /** Where departures from this runway send their noise first. */
  area: string
}

/**
 * The runway directions the hint chooses between: 25 (west, the preferential runway, departures
 * over Brussels), 07 (east, the Flemish belt), and the cross runway 01/19.
 */
export const RUNWAYS: readonly Runway[] = [
  { id: '25', headingDeg: 245, area: 'Brussels' },
  { id: '07', headingDeg: 65, area: 'Eastern Flemish belt' },
  { id: '01', headingDeg: 15, area: 'Cross runway, north' },
  { id: '19', headingDeg: 195, area: 'Cross runway, south' },
]

/** The preferential runway, kept unless the wind rules it out. */
export const PREFERRED_RUNWAY: RunwayId = '25'

/** Opt-in polling of live traffic: one OpenSky query every this many seconds. */
export const POLL_INTERVAL_S = 30

/** How many local days ahead the forecast covers, today excluded. */
export const FORECAST_DAYS = 3

type Ring = [lon: number, lat: number][]

/**
 * Reference edges, drawn faint and dashed on the map: context, not the noise display.
 * Approximate outlines (GeoJSON order: longitude, latitude), traced by hand to a few hundred
 * metres; good enough to locate the field, not for any boundary question.
 */
export const REFERENCE_AREAS: readonly { id: string; name: string; ring: Ring }[] = [
  {
    id: 'brussels-capital',
    name: 'Brussels-Capital Region',
    ring: [
      [4.244, 50.817],
      [4.283, 50.795],
      [4.315, 50.797],
      [4.329, 50.774],
      [4.381, 50.763],
      [4.421, 50.772],
      [4.448, 50.798],
      [4.482, 50.793],
      [4.471, 50.82],
      [4.437, 50.835],
      [4.448, 50.855],
      [4.43, 50.878],
      [4.4, 50.901],
      [4.37, 50.91],
      [4.339, 50.905],
      [4.31, 50.89],
      [4.29, 50.868],
      [4.26, 50.845],
      [4.244, 50.817],
    ],
  },
  {
    id: 'airport-belt',
    name: 'Flemish airport belt',
    ring: [
      [4.33, 50.918],
      [4.37, 50.962],
      [4.452, 50.985],
      [4.545, 50.972],
      [4.628, 50.932],
      [4.64, 50.884],
      [4.598, 50.852],
      [4.531, 50.838],
      [4.474, 50.846],
      [4.448, 50.872],
      [4.41, 50.9],
      [4.37, 50.912],
      [4.33, 50.918],
    ],
  },
]
