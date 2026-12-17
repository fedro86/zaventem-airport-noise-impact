/**
 * DOMAIN — facts of Brussels Airport (EBBR, Zaventem): where it is, its runways, the window the
 * map and the traffic query look at, and two reference outlines. Constants only, written once.
 *
 * The outlines are deliberately approximate (a handful of vertices each): the map draws them as
 * faint dashed context, not as legal borders.
 */

/** [latitude, longitude] in decimal degrees (WGS 84). */
export type LatLon = [number, number]

export const AIRPORT = {
  icao: 'EBBR',
  name: 'Brussels Airport',
  town: 'Zaventem',
  /** The aerodrome reference point. */
  position: [50.9014, 4.4844] as LatLon,
}

/** A box in degrees: the traffic query and the noise field cover it. */
export interface GeoWindow {
  south: number
  west: number
  north: number
  east: number
}

/** The study window: Brussels, the airport and the Flemish belt around it (about 70 × 55 km). */
export const STUDY_WINDOW: GeoWindow = { south: 50.65, west: 4.0, north: 51.15, east: 5.0 }

/** The map's opening zoom: the airport, Brussels and the belt in one view. */
export const MAP_ZOOM = 11

/** The runway ends a wind hint can name. 25L/25R share one heading, so do 07L/07R. */
export type RunwayId = '25' | '07' | '01' | '19'

export interface Runway {
  id: RunwayId
  /** True heading flown on take-off, in degrees (wind directions are true too). */
  headingDeg: number
  /** Whom its departures fly over, in plain words. */
  over: string
}

export const RUNWAYS: Runway[] = [
  { id: '25', headingDeg: 245, over: 'departures head west, toward Brussels' },
  { id: '07', headingDeg: 65, over: 'departures head east, over the Flemish belt' },
  { id: '01', headingDeg: 15, over: 'cross runway, departures to the north' },
  { id: '19', headingDeg: 195, over: 'cross runway, departures to the south' },
]

/** The preferential runway: the one the hint keeps unless the wind rules it out. */
export const PREFERRED_RUNWAY: RunwayId = '25'

/** Approximate outline of the Brussels-Capital Region, [lat, lon] clockwise. */
export const BRUSSELS_REGION_OUTLINE: LatLon[] = [
  [50.9137, 4.3684],
  [50.9035, 4.4032],
  [50.8873, 4.4251],
  [50.8694, 4.4361],
  [50.8566, 4.4723],
  [50.8366, 4.4686],
  [50.8228, 4.4799],
  [50.8037, 4.4504],
  [50.7863, 4.4313],
  [50.7712, 4.4148],
  [50.7764, 4.3802],
  [50.7958, 4.3433],
  [50.8042, 4.3045],
  [50.8183, 4.2618],
  [50.8395, 4.2522],
  [50.8616, 4.2838],
  [50.8865, 4.2915],
  [50.9028, 4.3164],
  [50.9137, 4.3684],
]

/** Approximate outline of the Flemish municipalities that ring the airport (the "airport belt"). */
export const AIRPORT_BELT_OUTLINE: LatLon[] = [
  [50.9573, 4.3008],
  [50.9922, 4.4136],
  [50.9879, 4.5376],
  [50.9616, 4.6427],
  [50.9035, 4.6812],
  [50.8531, 4.6455],
  [50.8226, 4.5634],
  [50.8228, 4.4799],
  [50.8366, 4.4686],
  [50.8566, 4.4723],
  [50.8694, 4.4361],
  [50.8873, 4.4251],
  [50.9035, 4.4032],
  [50.9137, 4.3684],
  [50.9028, 4.3164],
  [50.9257, 4.2833],
  [50.9573, 4.3008],
]
