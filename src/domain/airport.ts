/**
 * DOMAIN — facts of Brussels Airport (EBBR, Zaventem) and its surroundings, written once:
 * the airport, its runways, the study window the traffic is queried for, and the approximate
 * outlines drawn as reference edges on the map. Constants only (no rules), so no test.
 */

export interface LatLon {
  lat: number
  lon: number
}

/** Brussels Airport reference point (ICAO EBBR). */
export const EBBR = {
  icao: 'EBBR',
  name: 'Brussels Airport',
  lat: 50.9014,
  lon: 4.4844,
} as const

/** Local time zone of the airport, for the weather service and its day boundaries. */
export const AIRPORT_TIME_ZONE = 'Europe/Brussels'

export type RunwayId = '25' | '07' | '01' | '19'

export interface Runway {
  id: RunwayId
  /** True heading of the runway direction, in degrees. */
  headingDeg: number
  /** Where departures from this runway take their noise, in a few words. */
  noiseArea: string
}

/**
 * The runway directions the hint chooses between (25L/25R and 07L/07R share a heading).
 * Headings are true, rounded to the degree.
 */
export const RUNWAYS: readonly Runway[] = [
  { id: '25', headingDeg: 244, noiseArea: 'departures toward Brussels' },
  { id: '07', headingDeg: 64, noiseArea: 'departures over the eastern Flemish belt' },
  { id: '01', headingDeg: 14, noiseArea: 'cross runway, departures to the north' },
  { id: '19', headingDeg: 194, noiseArea: 'cross runway, departures to the south' },
]

/** The preferential runway, kept unless the wind rules it out. */
export const PREFERRED_RUNWAY: RunwayId = '25'

/** The study window: aircraft inside it are queried and drawn. Degrees, WGS84. */
export const STUDY_BOUNDS = {
  south: 50.65,
  west: 4.05,
  north: 51.15,
  east: 4.95,
} as const

export type StudyBounds = typeof STUDY_BOUNDS

/** Initial map zoom on EBBR. */
export const MAP_ZOOM = 11

/** A GeoJSON polygon feature, with the name of the area it outlines. */
export interface OutlineFeature {
  type: 'Feature'
  properties: { name: string }
  geometry: { type: 'Polygon'; coordinates: [number, number][][] }
}

/** [lat, lon] pairs (the way they are read off a map) to a closed GeoJSON ring of [lon, lat]. */
function ring(points: [number, number][]): [number, number][] {
  const coordinates = points.map(([lat, lon]): [number, number] => [lon, lat])
  return [...coordinates, coordinates[0]!]
}

/**
 * Approximate outlines, for context only: the Brussels-Capital Region and the Flemish
 * municipalities around the airport (Machelen, Zaventem, Steenokkerzeel, Kortenberg, Kraainem,
 * Wezembeek-Oppem, Vilvoorde). Hand-traced, a few hundred metres off in places.
 */
export const REFERENCE_OUTLINES: readonly OutlineFeature[] = [
  {
    type: 'Feature',
    properties: { name: 'Brussels-Capital Region' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        ring([
          [50.914, 4.374],
          [50.903, 4.425],
          [50.88, 4.437],
          [50.868, 4.478],
          [50.843, 4.482],
          [50.82, 4.454],
          [50.796, 4.452],
          [50.777, 4.404],
          [50.796, 4.33],
          [50.811, 4.29],
          [50.823, 4.245],
          [50.849, 4.271],
          [50.872, 4.293],
          [50.899, 4.322],
        ]),
      ],
    },
  },
  {
    type: 'Feature',
    properties: { name: 'Flemish airport belt' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        ring([
          [50.952, 4.385],
          [50.968, 4.47],
          [50.962, 4.58],
          [50.925, 4.65],
          [50.878, 4.625],
          [50.845, 4.545],
          [50.853, 4.49],
          [50.873, 4.48],
          [50.885, 4.44],
          [50.905, 4.427],
          [50.918, 4.38],
        ]),
      ],
    },
  },
]
