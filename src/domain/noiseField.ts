/**
 * DOMAIN — the relative noise field: a Gaussian kernel density over the study window.
 *
 * Each aircraft contributes its position and a short stretch of its track behind it (from its
 * heading and ground speed, the same way for live positions and for the bundled sample). The
 * kernel's weight rises with the aircraft's placeholder dB(A) level and falls with altitude;
 * its width grows a little with altitude, as sound spreads before it reaches the ground.
 *
 * This is a relative picture for comparing places and moments, not a regulatory contour (no
 * Lden, no Lnight, no propagation model): the page says so.
 */

/** The level at which one aircraft on the ground weighs 1. */
export const REFERENCE_DB = 85
/** The weight is divided by e for every this many metres of altitude. */
export const ALTITUDE_SCALE_M = 1200
/** The kernel's width (one standard deviation) for an aircraft on the ground... */
export const KERNEL_SIGMA_M = 700
/** ...plus this many metres of width per metre of altitude. */
export const SIGMA_PER_ALTITUDE = 0.25
/** The stretch of track behind each aircraft, in seconds of flight. */
export const TRACK_S = 60
/** Points sampled along that stretch, the aircraft's own position not included. */
export const TRACK_POINTS = 4
/** Each step back along the track keeps this share of the weight of the one before. */
export const TRACK_FADE = 0.6
/**
 * The density that reaches the top of the color ramp: a fixed scale, set on the sample, so the
 * darkest color always means loud rather than "the loudest place at this moment".
 */
export const FULL_SCALE = 6

const METRES_PER_DEGREE_LAT = 111_320

/** What the field needs from an aircraft. */
export interface FieldSource {
  lat: number
  lon: number
  altitudeM: number
  db: number
  /** Degrees true, the direction it flies; unknown means no track. */
  headingDeg: number | null
  /** Ground speed in metres per second; unknown means no track. */
  speedMps: number | null
}

export interface KernelPoint {
  lat: number
  lon: number
  weight: number
  sigmaM: number
}

export interface Bounds {
  south: number
  west: number
  north: number
  east: number
}

export interface DensityGrid {
  bounds: Bounds
  cols: number
  rows: number
  /** Row-major, north row first: `values[row * cols + col]`. */
  values: Float64Array
}

/** The kernel weight of an aircraft at `db` dB(A) and `altitudeM` metres (below 0 counts as 0). */
export function kernelWeight(db: number, altitudeM: number): number {
  return 10 ** ((db - REFERENCE_DB) / 20) * Math.exp(-Math.max(0, altitudeM) / ALTITUDE_SCALE_M)
}

/** The kernel width at `altitudeM` metres. */
export function kernelSigmaM(altitudeM: number): number {
  return KERNEL_SIGMA_M + SIGMA_PER_ALTITUDE * Math.max(0, altitudeM)
}

/** The point `distanceM` metres from (lat, lon) along `bearingDeg` (flat-earth: short hops). */
export function offsetPosition(
  lat: number,
  lon: number,
  bearingDeg: number,
  distanceM: number,
): { lat: number; lon: number } {
  const bearing = (bearingDeg * Math.PI) / 180
  const dLat = (distanceM * Math.cos(bearing)) / METRES_PER_DEGREE_LAT
  const dLon =
    (distanceM * Math.sin(bearing)) / (METRES_PER_DEGREE_LAT * Math.cos((lat * Math.PI) / 180))
  return { lat: lat + dLat, lon: lon + dLon }
}

/** The kernel points of one aircraft: its position, then its track behind it, fading. */
export function kernelPoints(source: FieldSource): KernelPoint[] {
  const weight = kernelWeight(source.db, source.altitudeM)
  const sigmaM = kernelSigmaM(source.altitudeM)
  const points: KernelPoint[] = [{ lat: source.lat, lon: source.lon, weight, sigmaM }]
  const { headingDeg, speedMps } = source
  if (headingDeg === null || speedMps === null || speedMps <= 0) return points
  const step = (speedMps * TRACK_S) / TRACK_POINTS
  for (let i = 1; i <= TRACK_POINTS; i++) {
    const at = offsetPosition(source.lat, source.lon, headingDeg + 180, step * i)
    points.push({ ...at, weight: weight * TRACK_FADE ** i, sigmaM })
  }
  return points
}

/** The density field of `points` over `bounds`, on a `cols` × `rows` grid of cell centres. */
export function densityGrid(
  points: readonly KernelPoint[],
  bounds: Bounds,
  cols: number,
  rows: number,
): DensityGrid {
  const values = new Float64Array(cols * rows)
  const midLat = ((bounds.north + bounds.south) / 2) * (Math.PI / 180)
  const cellLatM = ((bounds.north - bounds.south) / rows) * METRES_PER_DEGREE_LAT
  const cellLonM = ((bounds.east - bounds.west) / cols) * METRES_PER_DEGREE_LAT * Math.cos(midLat)
  for (const point of points) {
    if (!(point.weight > 0)) continue
    // Point position in cell units, from the north-west corner.
    const px = ((point.lon - bounds.west) / (bounds.east - bounds.west)) * cols
    const py = ((bounds.north - point.lat) / (bounds.north - bounds.south)) * rows
    const reachX = Math.ceil((3 * point.sigmaM) / cellLonM)
    const reachY = Math.ceil((3 * point.sigmaM) / cellLatM)
    const twoSigma2 = 2 * point.sigmaM * point.sigmaM
    for (
      let row = Math.max(0, Math.floor(py) - reachY);
      row <= Math.min(rows - 1, Math.floor(py) + reachY);
      row++
    ) {
      const dy = (row + 0.5 - py) * cellLatM
      for (
        let col = Math.max(0, Math.floor(px) - reachX);
        col <= Math.min(cols - 1, Math.floor(px) + reachX);
        col++
      ) {
        const dx = (col + 0.5 - px) * cellLonM
        values[row * cols + col]! += point.weight * Math.exp(-(dx * dx + dy * dy) / twoSigma2)
      }
    }
  }
  return { bounds, cols, rows, values }
}

/**
 * Where a density sits on the color ramp, from 0 (nothing) to 1 (FULL_SCALE and above).
 * Logarithmic, so the faint edges and the loud core both get their part of the ramp.
 */
export function rampLevel(density: number): number {
  if (!(density > 0)) return 0
  return Math.min(1, Math.log1p(density) / Math.log1p(FULL_SCALE))
}

/** The field's grid over the study window: cells of about 330 m. */
export const FIELD_COLS = 190
export const FIELD_ROWS = 168
