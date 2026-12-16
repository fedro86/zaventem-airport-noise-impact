/**
 * DOMAIN — facts of the airport's world, written once (AGENTS.md > Supporting folders).
 * Coordinates are WGS84 degrees. The outlines are approximate: context on the map, not
 * administrative boundaries.
 */

export interface LatLon {
  lat: number
  lon: number
}

/** A south-west / north-east box in degrees. */
export interface Bounds {
  south: number
  west: number
  north: number
  east: number
}

/** A named outline drawn as a reference edge: a closed ring of [lat, lon] pairs. */
export interface Outline {
  id: string
  name: string
  ring: [number, number][]
}

export const AIRPORT_ICAO = 'EBBR'
export const AIRPORT_NAME = 'Brussels Airport'
/** Aerodrome reference point of EBBR. */
export const EBBR: LatLon = { lat: 50.9014, lon: 4.4844 }
/** The time zone of the airport's local days (forecast, observation time). */
export const AIRPORT_TIME_ZONE = 'Europe/Brussels'

/** The map's opening view: centred on Zaventem, the airport belt in sight. */
export const MAP_ZOOM = 11

/** The study window: the box OpenSky is asked about, and the extent of the noise field. */
export const STUDY_WINDOW: Bounds = { south: 50.62, west: 4.02, north: 51.18, east: 4.98 }

/** Live positions are polled at this pace, when the user turns polling on. */
export const POLL_INTERVAL_S = 30

/** Brussels-Capital Region, approximate (19 communes). */
export const BRUSSELS_REGION: Outline = {
  id: 'brussels',
  name: 'Brussels-Capital Region',
  ring: [
    [50.9137, 4.403],
    [50.903, 4.435],
    [50.889, 4.438],
    [50.872, 4.468],
    [50.853, 4.481],
    [50.827, 4.475],
    [50.813, 4.45],
    [50.796, 4.43],
    [50.778, 4.405],
    [50.78, 4.36],
    [50.796, 4.327],
    [50.809, 4.305],
    [50.818, 4.273],
    [50.833, 4.244],
    [50.854, 4.256],
    [50.868, 4.284],
    [50.883, 4.295],
    [50.895, 4.33],
    [50.908, 4.37],
  ],
}

/**
 * The Flemish airport belt, approximate: the communes of the Noordrand and Oostrand around the
 * airport (Machelen, Vilvoorde, Steenokkerzeel, Kampenhout, Kortenberg, Zaventem, Kraainem,
 * Wezembeek-Oppem), up to the Brussels edge.
 */
export const AIRPORT_BELT: Outline = {
  id: 'belt',
  name: 'Flemish airport belt',
  ring: [
    [50.975, 4.39],
    [50.982, 4.56],
    [50.951, 4.66],
    [50.902, 4.7],
    [50.852, 4.64],
    [50.836, 4.53],
    [50.853, 4.481],
    [50.872, 4.468],
    [50.889, 4.438],
    [50.903, 4.435],
    [50.9137, 4.403],
    [50.925, 4.365],
    [50.952, 4.36],
  ],
}

export const REFERENCE_OUTLINES: Outline[] = [BRUSSELS_REGION, AIRPORT_BELT]
