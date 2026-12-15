/**
 * DOMAIN — plain geography around Brussels Airport. Pure functions, no Vue, no I/O.
 */

export interface LatLon {
  lat: number
  lon: number
}

/** Brussels Airport (EBBR / Zaventem), aerodrome reference point (approximate). */
export const EBBR: LatLon = { lat: 50.9014, lon: 4.4844 }

/** Study window for aircraft: about 45 km around the airport, Brussels to Leuven and Mechelen. */
export const STUDY_BOUNDS = { lamin: 50.6, lomin: 4.0, lamax: 51.2, lomax: 5.0 } as const

/** First view of the map: Brussels in the west to the airport belt in the east. */
export const HOME_VIEW: [LatLon, LatLon] = [
  { lat: 50.79, lon: 4.27 },
  { lat: 50.97, lon: 4.62 },
]

const EARTH_RADIUS_M = 6_371_000
const toRad = (deg: number) => (deg * Math.PI) / 180
const toDeg = (rad: number) => (rad * 180) / Math.PI

/** The point reached from `from` after `distanceM` metres on `bearingDeg` (great circle). */
export function destination(from: LatLon, bearingDeg: number, distanceM: number): LatLon {
  const d = distanceM / EARTH_RADIUS_M
  const b = toRad(bearingDeg)
  const lat1 = toRad(from.lat)
  const lon1 = toRad(from.lon)
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b))
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(b) * Math.sin(d) * Math.cos(lat1),
      Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
    )
  return { lat: toDeg(lat2), lon: ((toDeg(lon2) + 540) % 360) - 180 }
}

/** Great-circle distance in metres. */
export function distanceM(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}
