/**
 * DOMAIN — the relative noise field: a Gaussian kernel density over aircraft positions.
 *
 * Each aircraft adds a kernel at its position and at a short stretch of its track behind it.
 * A kernel's weight rises with the aircraft's placeholder level (an energy ratio, 10^(dB/10))
 * and falls with altitude (spreading: 1 / (1 + (h / H)^2)); its width grows with altitude, as
 * sound from higher up reaches a wider, quieter footprint. The result is a relative field for
 * comparing places at one moment, not a regulatory contour (Lden) nor a measurement.
 * Tested in noiseField.test.ts.
 */
import type { Aircraft, TrackPoint } from '@/domain/aircraft'
import { destinationPoint, normalizeDegrees } from '@/domain/geo'
import { placeholderLevel } from '@/domain/noiseLevels'

/** The level whose kernel weighs 1 at ground level. */
export const REFERENCE_DB = 85
/** The altitude at which the weight has halved. */
export const HALF_WEIGHT_ALTITUDE_M = 600
/** Altitude assumed for an airborne aircraft that sends none. */
export const UNKNOWN_ALTITUDE_M = 1500
/** Above this, an aircraft is left out: its kernel would not show. */
export const MAX_ALTITUDE_M = 7000
/** Taxiing and rolling aircraft count for a quarter. */
export const GROUND_FACTOR = 0.25
/** Points of track behind the current position, their spacing in time and their fading. */
export const TRAIL_POINTS = 4
export const TRAIL_STEP_S = 15
export const TRAIL_DECAY = 0.7

export interface NoiseSource {
  lat: number
  lon: number
  weight: number
  /** Kernel standard deviation, in metres. */
  sigmaM: number
}

export interface GridBounds {
  south: number
  west: number
  north: number
  east: number
}

const clampAltitude = (altitudeM: number) => Math.max(0, altitudeM)

/** Weight of one kernel: rises with the level, falls with altitude. */
export function kernelWeight(db: number, altitudeM: number): number {
  const spreading = 1 + (clampAltitude(altitudeM) / HALF_WEIGHT_ALTITUDE_M) ** 2
  return 10 ** ((db - REFERENCE_DB) / 10) / spreading
}

/** Width of one kernel: wider with altitude. */
export function kernelSigmaM(altitudeM: number): number {
  return 350 + 0.6 * clampAltitude(altitudeM)
}

/** Positions behind an aircraft from its heading and speed, when no trail was recorded. */
export function synthesizeTrail(aircraft: Aircraft): TrackPoint[] {
  const { headingDeg, speedMs, onGround } = aircraft
  if (onGround || headingDeg === null || speedMs === null || speedMs <= 0) return []
  const back = normalizeDegrees(headingDeg + 180)
  return Array.from({ length: TRAIL_POINTS }, (_, index) => {
    const seconds = (index + 1) * TRAIL_STEP_S
    const point = destinationPoint(aircraft, back, speedMs * seconds)
    const altitudeM =
      aircraft.altitudeM === null
        ? null
        : clampAltitude(aircraft.altitudeM - (aircraft.verticalRateMs ?? 0) * seconds)
    return { ...point, altitudeM }
  })
}

/** The kernels of every aircraft: its position, then its track behind it, fading. */
export function noiseSources(aircraft: readonly Aircraft[]): NoiseSource[] {
  return aircraft.flatMap((plane) => {
    const { db } = placeholderLevel(plane)
    const altitudeOf = (point: TrackPoint) =>
      plane.onGround ? 0 : (point.altitudeM ?? UNKNOWN_ALTITUDE_M)
    if (altitudeOf(plane) > MAX_ALTITUDE_M) return []
    const trail = plane.trail.length ? plane.trail.slice(0, TRAIL_POINTS) : synthesizeTrail(plane)
    const factor = plane.onGround ? GROUND_FACTOR : 1
    return [plane, ...trail].map((point, index) => {
      const altitudeM = altitudeOf(point)
      return {
        lat: point.lat,
        lon: point.lon,
        weight: kernelWeight(db, altitudeM) * factor * TRAIL_DECAY ** index,
        sigmaM: kernelSigmaM(altitudeM),
      }
    })
  })
}

const M_PER_DEG_LAT = 111_320

/**
 * Sums the kernels on a `cols` × `rows` grid of cell centres over `bounds`; row 0 is the
 * northern edge. Each kernel is cut at 3 sigma.
 */
export function densityGrid(
  sources: readonly NoiseSource[],
  bounds: GridBounds,
  cols: number,
  rows: number,
): Float64Array {
  const grid = new Float64Array(cols * rows)
  if (cols <= 0 || rows <= 0) return grid
  const mPerDegLon = M_PER_DEG_LAT * Math.cos(((bounds.north + bounds.south) / 2) * (Math.PI / 180))
  const cellW = ((bounds.east - bounds.west) / cols) * mPerDegLon
  const cellH = ((bounds.north - bounds.south) / rows) * M_PER_DEG_LAT
  if (!(cellW > 0) || !(cellH > 0)) return grid
  for (const source of sources) {
    // Source position in cell units, from the north-west corner.
    const x = ((source.lon - bounds.west) * mPerDegLon) / cellW - 0.5
    const y = ((bounds.north - source.lat) * M_PER_DEG_LAT) / cellH - 0.5
    const reach = 3 * source.sigmaM
    const c0 = Math.max(0, Math.floor(x - reach / cellW))
    const c1 = Math.min(cols - 1, Math.ceil(x + reach / cellW))
    const r0 = Math.max(0, Math.floor(y - reach / cellH))
    const r1 = Math.min(rows - 1, Math.ceil(y + reach / cellH))
    const twoSigma2 = 2 * source.sigmaM ** 2
    for (let r = r0; r <= r1; r++) {
      const dy = (r - y) * cellH
      for (let c = c0; c <= c1; c++) {
        const dx = (c - x) * cellW
        grid[r * cols + c]! += source.weight * Math.exp(-(dx * dx + dy * dy) / twoSigma2)
      }
    }
  }
  return grid
}

/** Field value at which the colour reaches 63 % of the ramp. */
export const FIELD_SCALE = 0.8

/** A field value mapped onto [0, 1]: soft saturation where many kernels overlap. */
export function fieldIntensity(value: number): number {
  return value <= 0 ? 0 : 1 - Math.exp(-value / FIELD_SCALE)
}

/** Below this intensity a cell stays transparent. */
export const VISIBLE_FROM = 0.01

/**
 * The colour ramp of the field, from the faint edge (pale amber) to the loudest cells (dark
 * red): [t, r, g, b, alpha 0–1]. A data scale, shared by the map and its legend.
 */
export const NOISE_RAMP: readonly (readonly [number, number, number, number, number])[] = [
  [0, 255, 236, 179, 0],
  [0.12, 255, 230, 160, 0.3],
  [0.3, 253, 205, 112, 0.45],
  [0.5, 244, 140, 60, 0.58],
  [0.75, 205, 52, 34, 0.72],
  [1, 120, 10, 18, 0.85],
]

/** The RGBA bytes (0–255) of an intensity in [0, 1]. */
export function noiseColor(intensity: number): [number, number, number, number] {
  if (!(intensity >= VISIBLE_FROM)) return [0, 0, 0, 0]
  const t = Math.min(1, intensity)
  let index = 1
  while (index < NOISE_RAMP.length - 1 && NOISE_RAMP[index]![0] < t) index++
  const low = NOISE_RAMP[index - 1]!
  const high = NOISE_RAMP[index]!
  const f = (t - low[0]) / (high[0] - low[0])
  const mix = (channel: 1 | 2 | 3 | 4) => low[channel] + (high[channel] - low[channel]) * f
  return [Math.round(mix(1)), Math.round(mix(2)), Math.round(mix(3)), Math.round(mix(4) * 255)]
}

/**
 * Live positions with their recorded track: each airborne aircraft seen in `previous` gets
 * its previous position (and that one's trail) as its trail, most recent first, at most
 * TRAIL_POINTS long. A position that has not moved is not repeated. Aircraft on the ground
 * or new to the window start without a trail (noiseSources then synthesizes one).
 */
export function mergeTrails(previous: readonly Aircraft[], next: readonly Aircraft[]): Aircraft[] {
  const before = new Map(previous.map((plane) => [plane.id, plane]))
  return next.map((plane) => {
    const last = before.get(plane.id)
    if (!last || plane.onGround) return { ...plane, trail: [] }
    const moved = last.lat !== plane.lat || last.lon !== plane.lon
    const trail = moved
      ? [{ lat: last.lat, lon: last.lon, altitudeM: last.altitudeM }, ...last.trail]
      : last.trail
    return { ...plane, trail: trail.slice(0, TRAIL_POINTS) }
  })
}
