/** Brussels Airport (EBBR / Zaventem) aerodrome reference point. */
export const EBBR = { lat: 50.9014, lon: 4.4844, name: 'Brussels Airport (EBBR)' } as const

export interface BBox {
  lamin: number
  lomin: number
  lamax: number
  lomax: number
}

/**
 * Study window around Brussels used for both the OpenSky query and the noise grid.
 * Roughly 60 km north–south and 65 km east–west, centred a little west of the
 * airport so the whole Brussels-Capital Region is inside it.
 */
export const STUDY_BBOX: BBox = {
  lamin: 50.62,
  lomin: 4.0,
  lamax: 51.16,
  lomax: 4.95
}

const EARTH_RADIUS_M = 6_371_000
const DEG = Math.PI / 180

/** Metres between two WGS84 points (equirectangular approximation, fine at this scale). */
export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const x = (lon2 - lon1) * DEG * Math.cos(((lat1 + lat2) / 2) * DEG)
  const y = (lat2 - lat1) * DEG
  return Math.sqrt(x * x + y * y) * EARTH_RADIUS_M
}

/** Move a point by `meters` along a true bearing (degrees). */
export function destination(lat: number, lon: number, bearingDeg: number, meters: number): { lat: number, lon: number } {
  const d = meters / EARTH_RADIUS_M
  const b = bearingDeg * DEG
  const dLat = d * Math.cos(b)
  const dLon = (d * Math.sin(b)) / Math.cos(lat * DEG)
  return { lat: lat + dLat / DEG, lon: lon + dLon / DEG }
}

export function inBBox(lat: number, lon: number, bbox: BBox): boolean {
  return lat >= bbox.lamin && lat <= bbox.lamax && lon >= bbox.lomin && lon <= bbox.lomax
}

/** Web Mercator y for a latitude (unitless, monotonic). */
export function mercatorY(lat: number): number {
  return Math.log(Math.tan(Math.PI / 4 + (lat * DEG) / 2))
}

export function inverseMercatorY(y: number): number {
  return (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / DEG
}
