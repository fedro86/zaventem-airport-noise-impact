/**
 * DOMAIN — the relative noise field: a Gaussian kernel density of aircraft positions and short
 * track stretches, each weighted by its placeholder level and its altitude. A RELATIVE field to
 * compare places at one moment, not a regulatory contour (Lden, Lnight) and not a measurement.
 */
import { METRES_PER_DEGREE, TRAIL_S, trackStretch, type Aircraft } from '@/domain/aircraft'
import type { StudyBounds } from '@/domain/airport'
import { noiseLevelDb } from '@/domain/noiseLevels'

/** The level whose kernel weighs 1 at ground level. */
export const REFERENCE_DB = 85
/** Every this many dB more, the weight doubles (the usual "twice as loud" rule of thumb). */
export const DOUBLING_DB = 10
/** Every this many metres higher, the weight halves. */
export const ALTITUDE_HALVING_M = 600
/** Spread of each kernel on the ground. */
export const KERNEL_SIGMA_M = 1200
/** Kernels are cut at this many sigmas (beyond, the weight is under 1 %). */
const CUTOFF_SIGMAS = 3
/** How much the oldest point of a track stretch weighs, relative to the aircraft itself. */
export const TRAIL_TAIL_FACTOR = 0.4
/** Log gain of the colour ramp: higher shows faint areas more. */
export const RAMP_GAIN = 40

/** Kernel weight of one point: rises with the level, falls with altitude. */
export function kernelWeight(db: number, altitudeM: number): number {
  const loudness = 2 ** ((db - REFERENCE_DB) / DOUBLING_DB)
  const height = 2 ** (-Math.max(0, altitudeM) / ALTITUDE_HALVING_M)
  return loudness * height
}

export interface NoiseSource {
  lat: number
  lon: number
  weight: number
}

/** Each aircraft's position and track stretch as weighted points (the older, the lighter). */
export function noiseSources(aircraft: readonly Aircraft[]): NoiseSource[] {
  return aircraft.flatMap((plane) => {
    const points = trackStretch(plane)
    if (!points) return []
    const db = noiseLevelDb(plane.typeCode, plane.category)
    return points.map((point) => ({
      lat: point.lat,
      lon: point.lon,
      weight:
        kernelWeight(db, point.altitudeM) * (1 - ((1 - TRAIL_TAIL_FACTOR) * point.ageS) / TRAIL_S),
    }))
  })
}

export interface DensityGrid {
  bounds: StudyBounds
  cols: number
  rows: number
  /** Row-major, north row first; same units as the weights. */
  values: Float64Array
  max: number
}

/** Sum of the Gaussian kernels of `sources` at the centre of each cell of the grid. */
export function densityGrid(
  sources: readonly NoiseSource[],
  bounds: StudyBounds,
  cols: number,
  rows: number,
  sigmaM = KERNEL_SIGMA_M,
): DensityGrid {
  const values = new Float64Array(cols * rows)
  const midLat = ((bounds.north + bounds.south) / 2) * (Math.PI / 180)
  const mPerLon = METRES_PER_DEGREE * Math.cos(midLat)
  const cellLat = (bounds.north - bounds.south) / rows
  const cellLon = (bounds.east - bounds.west) / cols
  const reachRows = Math.ceil((CUTOFF_SIGMAS * sigmaM) / (cellLat * METRES_PER_DEGREE))
  const reachCols = Math.ceil((CUTOFF_SIGMAS * sigmaM) / (cellLon * mPerLon))
  const twoSigma2 = 2 * sigmaM * sigmaM
  for (const source of sources) {
    if (!(source.weight > 0)) continue
    const row0 = Math.floor((bounds.north - source.lat) / cellLat)
    const col0 = Math.floor((source.lon - bounds.west) / cellLon)
    for (
      let row = Math.max(0, row0 - reachRows);
      row <= Math.min(rows - 1, row0 + reachRows);
      row++
    ) {
      const dy = (bounds.north - (row + 0.5) * cellLat - source.lat) * METRES_PER_DEGREE
      for (
        let col = Math.max(0, col0 - reachCols);
        col <= Math.min(cols - 1, col0 + reachCols);
        col++
      ) {
        const dx = (bounds.west + (col + 0.5) * cellLon - source.lon) * mPerLon
        values[row * cols + col]! += source.weight * Math.exp(-(dx * dx + dy * dy) / twoSigma2)
      }
    }
  }
  let max = 0
  for (const value of values) if (value > max) max = value
  return { bounds, cols, rows, values, max }
}

/**
 * Where a value sits on the colour ramp, 0 (nothing) to 1 (the strongest cell), on a log scale so
 * the whole ramp shows instead of one saturated core.
 */
export function rampLevel(value: number, max: number): number {
  if (!(max > 0) || !(value > 0)) return 0
  const share = Math.min(1, value / max)
  return Math.log1p(RAMP_GAIN * share) / Math.log1p(RAMP_GAIN)
}
