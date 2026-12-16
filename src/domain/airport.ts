/**
 * DOMAIN — facts of Brussels Airport's world, written once (AGENTS.md > Supporting folders):
 * where EBBR is, its runways, the study window the traffic is read from, and the approximate
 * reference edges drawn on the map. Imported by services, views and the board's mocks.
 */

/** A point on the map, in degrees (WGS84). */
export interface LatLon {
  lat: number
  lon: number
}

/** A latitude/longitude box, in degrees. */
export interface GeoWindow {
  south: number
  west: number
  north: number
  east: number
}

/** Brussels Airport (EBBR / Zaventem), airport reference point. */
export const EBBR: LatLon = { lat: 50.9014, lon: 4.4844 }

/** The time zone the forecast days are counted in. */
export const EBBR_TIME_ZONE = 'Europe/Brussels'

/**
 * The study window around Brussels: aircraft inside it are read from OpenSky and feed the noise
 * field. It covers the Brussels-Capital Region and the Flemish belt around the airport.
 */
export const STUDY_WINDOW: GeoWindow = { south: 50.7, west: 4.15, north: 51.1, east: 4.85 }

/** The map's first view. */
export const MAP_START_ZOOM = 11

/** A runway end, by its painted designator. */
export type Runway = '25' | '07' | '01' | '19'

/** Runway ends in the order a tie is broken (25 is the preferential runway). */
export const RUNWAYS: readonly Runway[] = ['25', '07', '01', '19']

/**
 * True heading of each runway end, in degrees, rounded to the designator (25L/25R and 07L/07R
 * are parallel, so one heading stands for both).
 */
export const RUNWAY_HEADING: Record<Runway, number> = { '25': 245, '07': 65, '01': 15, '19': 195 }

/** Where the departure noise of each runway end mostly goes. */
export const RUNWAY_NOISE_AREA: Record<Runway, string> = {
  '25': 'Departures toward Brussels',
  '07': 'Departures over the eastern Flemish belt',
  '01': 'Cross runway, toward the north',
  '19': 'Cross runway, toward the south',
}

/** A reference edge drawn on the map: a closed ring of [lat, lon] points. */
export interface ReferenceArea {
  id: string
  name: string
  ring: [number, number][]
}

/**
 * Approximate outlines, as context only (not administrative boundaries): the Brussels-Capital
 * Region and the Flemish municipalities around the airport (Zaventem, Machelen, Vilvoorde,
 * Steenokkerzeel, Kampenhout, Kortenberg, Kraainem, Wezembeek-Oppem).
 */
export const REFERENCE_AREAS: readonly ReferenceArea[] = [
  {
    id: 'brussels',
    name: 'Brussels-Capital Region (approximate)',
    ring: [
      [50.8183, 4.2438],
      [50.8, 4.26],
      [50.792, 4.29],
      [50.771, 4.307],
      [50.77, 4.345],
      [50.764, 4.37],
      [50.77, 4.395],
      [50.78, 4.425],
      [50.801, 4.437],
      [50.815, 4.482],
      [50.84, 4.47],
      [50.855, 4.453],
      [50.872, 4.435],
      [50.89, 4.425],
      [50.905, 4.4],
      [50.9137, 4.37],
      [50.905, 4.335],
      [50.89, 4.3],
      [50.875, 4.29],
      [50.855, 4.27],
      [50.835, 4.255],
    ],
  },
  {
    id: 'airport-belt',
    name: 'Flemish airport belt (approximate)',
    ring: [
      [50.93, 4.33],
      [50.918, 4.37],
      [50.908, 4.4],
      [50.892, 4.427],
      [50.873, 4.437],
      [50.856, 4.456],
      [50.84, 4.473],
      [50.815, 4.485],
      [50.82, 4.53],
      [50.85, 4.62],
      [50.91, 4.67],
      [50.965, 4.62],
      [50.985, 4.5],
      [50.975, 4.4],
      [50.945, 4.33],
    ],
  },
]
