/**
 * DOMAIN — small-distance geometry on the Earth's surface, good to a few metres over the
 * tens of kilometres of the study window. Tested in geo.test.ts.
 */

/** Mean Earth radius (m). */
const EARTH_RADIUS_M = 6_371_000

export interface LatLon {
  lat: number
  lon: number
}

const rad = (deg: number) => (deg * Math.PI) / 180
const deg = (radians: number) => (radians * 180) / Math.PI

/** Any angle folded into [0, 360). */
export function normalizeDegrees(value: number): number {
  const folded = value % 360
  return folded < 0 ? folded + 360 : folded === 0 ? 0 : folded
}

/** Great-circle distance between two points, in metres (haversine). */
export function distanceMeters(a: LatLon, b: LatLon): number {
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** The point reached from `from` after `meters` on the initial bearing `bearingDeg` (0 = north). */
export function destinationPoint(from: LatLon, bearingDeg: number, meters: number): LatLon {
  const angular = meters / EARTH_RADIUS_M
  const bearing = rad(bearingDeg)
  const lat1 = rad(from.lat)
  const lon1 = rad(from.lon)
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) + Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  )
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    )
  return { lat: deg(lat2), lon: ((deg(lon2) + 540) % 360) - 180 }
}
