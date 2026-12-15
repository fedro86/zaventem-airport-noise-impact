import type { Aircraft, TrackPoint } from './aircraft'
import { destination, distanceMeters, inverseMercatorY, mercatorY, type BBox } from './geo'
import { estimateNoise } from './noiseTable'

/**
 * Relative noise density. Each aircraft becomes a handful of weighted Gaussian
 * "sources" along its current position and a short stretch of its track.
 * This is a visual, relative field — not a regulatory Lden / Lnight contour.
 */

export interface NoiseSource {
  lat: number
  lon: number
  /** Relative kernel weight (unitless, >= 0). */
  weight: number
  /** Kernel standard deviation in metres. */
  sigmaM: number
}

/** Below this slant height the ground is treated as being at the reference distance. */
export const REFERENCE_HEIGHT_M = 300
/** dB level that maps to a weight of 1 at the reference height. */
export const REFERENCE_DB = 80
/** Above this altitude an aircraft no longer contributes (cruise traffic overhead). */
export const MAX_ALTITUDE_M = 6000
/** Aircraft taxiing on the ground count for this fraction of their airborne weight. */
export const GROUND_FACTOR = 0.25

/**
 * Kernel weight for one source point. Rises with the placeholder dB(A) (each
 * +10 dB is ×10 in energy) and falls with altitude by spherical spreading
 * (−20·log10(h / 300 m)), so a jet at 3 000 m weighs 1/100 of one at 300 m.
 */
export function kernelWeight(db: number, altitudeM: number, onGround = false): number {
  if (!Number.isFinite(db) || !Number.isFinite(altitudeM)) return 0
  if (altitudeM > MAX_ALTITUDE_M) return 0
  const height = Math.max(REFERENCE_HEIGHT_M, altitudeM)
  const receivedDb = db - 20 * Math.log10(height / REFERENCE_HEIGHT_M)
  const weight = Math.pow(10, (receivedDb - REFERENCE_DB) / 10)
  return onGround ? weight * GROUND_FACTOR : weight
}

/** The footprint widens with height: sound from higher aircraft spreads over a larger area. */
export function kernelSigma(altitudeM: number): number {
  return 700 + 0.4 * Math.max(0, Math.min(altitudeM, MAX_ALTITUDE_M))
}

/** Seconds of past flight reconstructed when no recorded track is available. */
export const TRAIL_SECONDS = 90
export const TRAIL_STEPS = 4

/**
 * The recent path of an aircraft, oldest first, ending at its current position.
 * Uses the recorded track if there is one (sample data, or positions accumulated
 * by polling); otherwise dead-reckons backwards from speed, heading and climb rate.
 */
export function recentPath(aircraft: Aircraft): TrackPoint[] {
  const current: TrackPoint = { lat: aircraft.lat, lon: aircraft.lon, altitudeM: aircraft.altitudeM }
  if (aircraft.track && aircraft.track.length > 0) {
    const last = aircraft.track[aircraft.track.length - 1]!
    const endsHere = distanceMeters(last.lat, last.lon, current.lat, current.lon) < 50
    return endsHere ? aircraft.track.slice() : [...aircraft.track, current]
  }
  if (aircraft.onGround || aircraft.velocityMs === null || aircraft.trackDeg === null || aircraft.velocityMs < 20) {
    return [current]
  }
  const points: TrackPoint[] = []
  for (let step = TRAIL_STEPS; step >= 1; step--) {
    const seconds = (TRAIL_SECONDS * step) / TRAIL_STEPS
    const back = destination(aircraft.lat, aircraft.lon, (aircraft.trackDeg + 180) % 360, aircraft.velocityMs * seconds)
    const altitude = Math.max(0, aircraft.altitudeM - (aircraft.verticalRateMs ?? 0) * seconds)
    points.push({ lat: back.lat, lon: back.lon, altitudeM: altitude })
  }
  points.push(current)
  return points
}

/**
 * Turn aircraft into weighted kernel sources. The current position counts fully;
 * earlier track points fade linearly so the newest part of the path dominates.
 */
export function aircraftToSources(aircraftList: readonly Aircraft[]): NoiseSource[] {
  const sources: NoiseSource[] = []
  for (const aircraft of aircraftList) {
    const { db } = estimateNoise(aircraft)
    if (db === null) continue
    const path = recentPath(aircraft)
    const n = path.length
    path.forEach((point, index) => {
      const recency = n === 1 ? 1 : 0.35 + (0.65 * index) / (n - 1)
      const onGround = aircraft.onGround && index === n - 1
      const weight = kernelWeight(db, point.altitudeM, onGround) * recency / Math.sqrt(n)
      if (weight > 0) {
        sources.push({ lat: point.lat, lon: point.lon, weight, sigmaM: kernelSigma(point.altitudeM) })
      }
    })
  }
  return sources
}

export interface DensityGrid {
  cols: number
  rows: number
  bbox: BBox
  /** Row-major values, row 0 = north edge. Rows are evenly spaced in Web Mercator. */
  values: Float32Array
  max: number
}

/** Latitude of the centre of a grid row (rows are evenly spaced in Mercator so the image aligns with the map). */
export function rowLatitude(row: number, rows: number, bbox: BBox): number {
  const top = mercatorY(bbox.lamax)
  const bottom = mercatorY(bbox.lamin)
  return inverseMercatorY(top - ((row + 0.5) / rows) * (top - bottom))
}

/** Sum Gaussian kernels on a grid. Each kernel is truncated at 3σ. */
export function densityGrid(sources: readonly NoiseSource[], bbox: BBox, cols: number, rows: number): DensityGrid {
  const values = new Float32Array(cols * rows)
  const rowLat = Array.from({ length: rows }, (_, r) => rowLatitude(r, rows, bbox))
  const colLon = Array.from({ length: cols }, (_, c) => bbox.lomin + ((c + 0.5) / cols) * (bbox.lomax - bbox.lomin))
  const midLat = (bbox.lamin + bbox.lamax) / 2
  const metersPerDegLat = 111_320
  const metersPerDegLon = 111_320 * Math.cos((midLat * Math.PI) / 180)

  for (const source of sources) {
    const reach = 3 * source.sigmaM
    const dLat = reach / metersPerDegLat
    const dLon = reach / metersPerDegLon
    if (source.lat + dLat < bbox.lamin || source.lat - dLat > bbox.lamax) continue
    if (source.lon + dLon < bbox.lomin || source.lon - dLon > bbox.lomax) continue
    const twoSigmaSq = 2 * source.sigmaM * source.sigmaM
    const cMin = Math.max(0, Math.floor(((source.lon - dLon - bbox.lomin) / (bbox.lomax - bbox.lomin)) * cols))
    const cMax = Math.min(cols - 1, Math.ceil(((source.lon + dLon - bbox.lomin) / (bbox.lomax - bbox.lomin)) * cols))
    for (let r = 0; r < rows; r++) {
      const lat = rowLat[r]!
      if (Math.abs(lat - source.lat) > dLat) continue
      const dy = (lat - source.lat) * metersPerDegLat
      for (let c = cMin; c <= cMax; c++) {
        const dx = (colLon[c]! - source.lon) * metersPerDegLon
        const d2 = dx * dx + dy * dy
        if (d2 > reach * reach) continue
        values[r * cols + c]! += source.weight * Math.exp(-d2 / twoSigmaSq)
      }
    }
  }

  let max = 0
  for (const v of values) if (v > max) max = v
  return { cols, rows, bbox, values, max }
}

/** Colour stops from faint to strong: pale amber → orange → red → dark red. */
export const RAMP: ReadonlyArray<{ at: number, rgb: [number, number, number], alpha: number }> = [
  { at: 0, rgb: [254, 243, 199], alpha: 0 },
  { at: 0.08, rgb: [253, 230, 138], alpha: 0.28 },
  { at: 0.3, rgb: [251, 146, 60], alpha: 0.5 },
  { at: 0.6, rgb: [220, 38, 38], alpha: 0.66 },
  { at: 1, rgb: [127, 29, 29], alpha: 0.8 }
]

export function rampColor(t: number): [number, number, number, number] {
  const x = Math.max(0, Math.min(1, t))
  for (let i = 1; i < RAMP.length; i++) {
    const a = RAMP[i - 1]!
    const b = RAMP[i]!
    if (x <= b.at) {
      const f = (x - a.at) / (b.at - a.at)
      return [
        Math.round(a.rgb[0] + f * (b.rgb[0] - a.rgb[0])),
        Math.round(a.rgb[1] + f * (b.rgb[1] - a.rgb[1])),
        Math.round(a.rgb[2] + f * (b.rgb[2] - a.rgb[2])),
        a.alpha + f * (b.alpha - a.alpha)
      ]
    }
  }
  const last = RAMP[RAMP.length - 1]!
  return [...last.rgb, last.alpha]
}

/**
 * Normalise a value to 0..1. A floor on the normaliser keeps a sky with one
 * distant aircraft from painting the whole map dark red. Square root compresses
 * the dynamic range so the fading tail stays visible.
 */
export const NORMALISATION_FLOOR = 2

export function normalise(value: number, max: number): number {
  const scale = Math.max(max, NORMALISATION_FLOOR)
  if (value <= 0) return 0
  return Math.sqrt(Math.min(1, value / scale))
}

/** RGBA pixels for the grid (one pixel per cell). */
export function gridToRgba(grid: DensityGrid): Uint8ClampedArray {
  const out = new Uint8ClampedArray(grid.cols * grid.rows * 4)
  for (let i = 0; i < grid.values.length; i++) {
    const t = normalise(grid.values[i]!, grid.max)
    if (t < 0.02) continue
    const [r, g, b, a] = rampColor(t)
    out[i * 4] = r
    out[i * 4 + 1] = g
    out[i * 4 + 2] = b
    out[i * 4 + 3] = Math.round(a * 255)
  }
  return out
}
