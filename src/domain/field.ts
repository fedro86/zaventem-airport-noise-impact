/**
 * DOMAIN — the noise field: a Gaussian kernel density over the study window.
 *
 * Each aircraft contributes its position and a short stretch of its track behind it, the
 * points weighted by `kernelWeight` (louder: more, higher: less) and fading with their age.
 * Sample tracks and live positions take the same path: `trackOf`, then `emitters`, then
 * `densityGrid`, then `tone`. It is a RELATIVE field: a picture of where the traffic weighs
 * most right now, not a regulatory contour and not a level in dB.
 */
import type { Bounds } from '@/domain/airport'
import { kernelWeight } from '@/domain/noise'

/** How far back the track behind an aircraft reaches, and the step between its points. */
export const TRACK_SECONDS = 90
export const TRACK_STEP_S = 15
/** Age at which a track point's share has fallen to about a third (1/e). */
export const TRACK_FADE_S = 60
/** Kernel width at ground level, and how much it widens per metre of altitude. */
export const KERNEL_SIGMA_M = 1400
export const KERNEL_SPREAD_PER_M = 0.6
/** The field's grid over the study window: about 300 m per cell. */
export const FIELD_COLS = 224
export const FIELD_ROWS = 208
/** Field value at which the tone reaches about two thirds of the ramp. */
export const FIELD_SATURATION = 1.6

const EARTH_RADIUS_M = 6_371_000
const RAD = Math.PI / 180

/** What the field needs to know about one aircraft. */
export interface FieldAircraft {
  lat: number
  lon: number
  altitudeM: number | null
  onGround: boolean
  speedMps: number | null
  headingDeg: number | null
  verticalRateMps: number | null
  db: number
}

export interface TrackPoint {
  lat: number
  lon: number
  altitudeM: number
  ageS: number
}

/** One kernel: a point of a track, with its weight and width. */
export interface Emitter {
  lat: number
  lon: number
  weight: number
  sigmaM: number
}

/**
 * The aircraft's position and its track over the last TRACK_SECONDS, drawn back along its
 * heading at its speed and climb rate (live positions have no history). An aircraft on the
 * ground, or without heading or speed, is its position alone.
 */
export function trackOf(aircraft: FieldAircraft): TrackPoint[] {
  const altitude = aircraft.onGround ? 0 : Math.max(0, aircraft.altitudeM ?? 0)
  const here: TrackPoint = { lat: aircraft.lat, lon: aircraft.lon, altitudeM: altitude, ageS: 0 }
  const { speedMps, headingDeg } = aircraft
  if (aircraft.onGround || speedMps === null || headingDeg === null || speedMps <= 0) return [here]
  const climb = aircraft.verticalRateMps ?? 0
  const points = [here]
  for (let age = TRACK_STEP_S; age <= TRACK_SECONDS; age += TRACK_STEP_S) {
    const back = speedMps * age
    const north = -back * Math.cos(headingDeg * RAD)
    const east = -back * Math.sin(headingDeg * RAD)
    points.push({
      lat: aircraft.lat + north / EARTH_RADIUS_M / RAD,
      lon: aircraft.lon + east / (EARTH_RADIUS_M * Math.cos(aircraft.lat * RAD)) / RAD,
      altitudeM: Math.max(0, altitude - climb * age),
      ageS: age,
    })
  }
  return points
}

/**
 * The kernels of one aircraft: each track point weighted by its own altitude, faded with its
 * age, and the fades shared out so the whole track weighs what the aircraft weighs where it is.
 */
export function emitters(aircraft: FieldAircraft): Emitter[] {
  const track = trackOf(aircraft)
  const fades = track.map((p) => Math.exp(-p.ageS / TRACK_FADE_S))
  const total = fades.reduce((a, b) => a + b, 0)
  return track.map((p, i) => ({
    lat: p.lat,
    lon: p.lon,
    weight: (kernelWeight(aircraft.db, p.altitudeM) * fades[i]!) / total,
    sigmaM: KERNEL_SIGMA_M + KERNEL_SPREAD_PER_M * p.altitudeM,
  }))
}

export interface DensityGrid {
  bounds: Bounds
  cols: number
  rows: number
  /** Row-major, row 0 at the north edge, each cell sampled at its centre. */
  values: Float64Array
  max: number
}

/** Sums every kernel over a cols × rows grid of the bounds (cut off at 3 sigma). */
export function densityGrid(
  kernels: Emitter[],
  bounds: Bounds,
  cols: number,
  rows: number,
): DensityGrid {
  const values = new Float64Array(cols * rows)
  const latStep = (bounds.north - bounds.south) / rows
  const lonStep = (bounds.east - bounds.west) / cols
  const midLat = (bounds.north + bounds.south) / 2
  const mPerLat = EARTH_RADIUS_M * RAD
  const mPerLon = mPerLat * Math.cos(midLat * RAD)
  for (const k of kernels) {
    if (!(k.weight > 0) || !Number.isFinite(k.lat) || !Number.isFinite(k.lon)) continue
    const reach = 3 * k.sigmaM
    const r0 = Math.max(0, Math.floor((bounds.north - k.lat - reach / mPerLat) / latStep))
    const r1 = Math.min(rows - 1, Math.ceil((bounds.north - k.lat + reach / mPerLat) / latStep))
    const c0 = Math.max(0, Math.floor((k.lon - bounds.west - reach / mPerLon) / lonStep))
    const c1 = Math.min(cols - 1, Math.ceil((k.lon - bounds.west + reach / mPerLon) / lonStep))
    const twoSigma2 = 2 * k.sigmaM * k.sigmaM
    for (let r = r0; r <= r1; r++) {
      const dy = (bounds.north - (r + 0.5) * latStep - k.lat) * mPerLat
      for (let c = c0; c <= c1; c++) {
        const dx = (bounds.west + (c + 0.5) * lonStep - k.lon) * mPerLon
        values[r * cols + c]! += k.weight * Math.exp(-(dx * dx + dy * dy) / twoSigma2)
      }
    }
  }
  let max = 0
  for (const v of values) if (v > max) max = v
  return { bounds, cols, rows, values, max }
}

/**
 * Where a field value sits on the colour ramp, 0 (nothing) to 1 (approached, not aimed at): a
 * saturating curve on a fixed scale, so the colours mean the same from one refresh to the next.
 */
export function tone(value: number): number {
  if (!(value > 0)) return 0
  return 1 - Math.exp(-value / FIELD_SATURATION)
}
