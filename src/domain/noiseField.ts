/**
 * DOMAIN — the relative noise field: a Gaussian kernel density over the study window.
 *
 * Each aircraft contributes its position and a short stretch of its track behind it (projected
 * back from its heading, speed and climb). Each point carries a kernel weight that rises with
 * the aircraft's placeholder level and falls with altitude, so traffic low and loud near the
 * airport dominates and high overflights barely show. The result is relative: it ranks places
 * by how much nearby traffic there is, it is not a regulatory noise contour.
 *
 * Live positions and the bundled sample both run through `aircraftSamples` → `densityField`.
 */
import type { Aircraft } from '@/domain/aircraft'
import type { GeoWindow } from '@/domain/airport'
import { placeholderLevel } from '@/domain/noiseLevels'

/** The level whose kernel weight is 1 on the ground. */
export const REFERENCE_DB = 80

/** Altitude at which the weight has halved, in metres. */
export const HALF_WEIGHT_ALTITUDE_M = 900

/** Kernel spread on the ground, and how much it widens per 1000 m of altitude (km). */
export const BASE_SIGMA_KM = 0.9
export const SIGMA_KM_PER_1000_M = 0.45

/** How far back the track stretch reaches, and in how many points. */
export const TRAIL_SECONDS = 60
export const TRAIL_POINTS = 4

const KM_PER_DEGREE_LAT = 111.32
const toRad = (deg: number) => (deg * Math.PI) / 180

/**
 * Kernel weight of one aircraft point: doubles every +10 dB(A) (perceived loudness) and falls
 * with the square of altitude (1/2 at HALF_WEIGHT_ALTITUDE_M). Negative altitudes count as 0.
 */
export function kernelWeight(db: number, altitudeM: number): number {
  const loudness = 2 ** ((db - REFERENCE_DB) / 10)
  const height = Math.max(0, altitudeM) / HALF_WEIGHT_ALTITUDE_M
  return loudness / (1 + height * height)
}

/** Kernel spread in km: sound from higher up reaches a wider, fainter area. */
export function kernelSigmaKm(altitudeM: number): number {
  return BASE_SIGMA_KM + (Math.max(0, altitudeM) / 1000) * SIGMA_KM_PER_1000_M
}

/** One weighted point of the density. */
export interface KernelSample {
  lat: number
  lon: number
  weight: number
  sigmaKm: number
}

/** Moves a point `km` kilometres along `bearingDeg` (flat-earth: fine over a few km). */
export function offset(lat: number, lon: number, bearingDeg: number, km: number) {
  const b = toRad(bearingDeg)
  return {
    lat: lat + (km * Math.cos(b)) / KM_PER_DEGREE_LAT,
    lon: lon + (km * Math.sin(b)) / (KM_PER_DEGREE_LAT * Math.cos(toRad(lat))),
  }
}

/**
 * The kernel points of one aircraft: its position, then TRAIL_POINTS points behind it along its
 * track, each lighter than the one before. Nothing for what is not an aircraft.
 */
export function aircraftSamples(aircraft: Aircraft): KernelSample[] {
  const level = placeholderLevel(aircraft)
  if (!level) return []
  const altitude = aircraft.onGround ? 0 : Math.max(0, aircraft.altitudeM ?? 0)
  const points: KernelSample[] = [
    {
      lat: aircraft.lat,
      lon: aircraft.lon,
      weight: kernelWeight(level.db, altitude),
      sigmaKm: kernelSigmaKm(altitude),
    },
  ]
  const { velocityMs, trackDeg } = aircraft
  if (velocityMs === null || trackDeg === null || velocityMs <= 1) return points
  for (let i = 1; i <= TRAIL_POINTS; i++) {
    const seconds = (TRAIL_SECONDS * i) / TRAIL_POINTS
    const back = offset(aircraft.lat, aircraft.lon, trackDeg + 180, (velocityMs * seconds) / 1000)
    const then = aircraft.onGround
      ? 0
      : Math.max(0, altitude - (aircraft.verticalRateMs ?? 0) * seconds)
    const fade = 1 - i / (TRAIL_POINTS + 1)
    points.push({
      ...back,
      weight: kernelWeight(level.db, then) * fade * 0.6,
      sigmaKm: kernelSigmaKm(then),
    })
  }
  return points
}

/** The grid the page draws: about 300 m per cell over the study window. */
export const FIELD_GRID = { cols: 160, rows: 144 } as const

/** A grid of density values over a window, row 0 at the north edge. */
export interface DensityField {
  window: GeoWindow
  cols: number
  rows: number
  /** `rows * cols` values, row-major from the north-west corner. */
  values: Float32Array
}

/** Sums the Gaussian kernels of `samples` at the centre of each cell of the grid. */
export function densityField(
  samples: readonly KernelSample[],
  window: GeoWindow,
  cols: number,
  rows: number,
): DensityField {
  const values = new Float32Array(cols * rows)
  const cellLat = (window.north - window.south) / rows
  const cellLon = (window.east - window.west) / cols
  const kmPerLon = KM_PER_DEGREE_LAT * Math.cos(toRad((window.north + window.south) / 2))
  for (const s of samples) {
    if (!(s.weight > 0) || !(s.sigmaKm > 0)) continue
    const reach = 3 * s.sigmaKm
    const r0 = Math.max(0, Math.floor((window.north - s.lat - reach / KM_PER_DEGREE_LAT) / cellLat))
    const r1 = Math.min(
      rows - 1,
      Math.ceil((window.north - s.lat + reach / KM_PER_DEGREE_LAT) / cellLat),
    )
    const c0 = Math.max(0, Math.floor((s.lon - window.west - reach / kmPerLon) / cellLon))
    const c1 = Math.min(cols - 1, Math.ceil((s.lon - window.west + reach / kmPerLon) / cellLon))
    const twoSigma2 = 2 * s.sigmaKm * s.sigmaKm
    for (let r = r0; r <= r1; r++) {
      const dy = (window.north - (r + 0.5) * cellLat - s.lat) * KM_PER_DEGREE_LAT
      for (let c = c0; c <= c1; c++) {
        const dx = (window.west + (c + 0.5) * cellLon - s.lon) * kmPerLon
        values[r * cols + c]! += s.weight * Math.exp(-(dx * dx + dy * dy) / twoSigma2)
      }
    }
  }
  return { window, cols, rows, values }
}

/** The density at which a cell is two-thirds of the way to the darkest colour. */
export const FIELD_SCALE = 0.9

/** Maps a density to [0, 1): 0 where there is nothing, nearing 1 where traffic piles up. */
export function fieldIntensity(value: number): number {
  return value > 0 ? 1 - Math.exp(-value / FIELD_SCALE) : 0
}

/** An RGB colour, 0–255 per channel. */
export type Rgb = [number, number, number]

/** Reads `#rgb` or `#rrggbb` (the form the tokens resolve to); null for anything else. */
export function parseHex(color: string): Rgb | null {
  const hex = color.trim().replace(/^#/, '')
  const full = hex.length === 3 ? [...hex].map((ch) => ch + ch).join('') : hex
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb
}

/** Below this intensity a cell stays transparent: the map shows through. */
export const VISIBLE_FROM = 0.02

/** The most opaque the field gets, so the streets stay readable under the core. */
export const MAX_ALPHA = 0.8

/**
 * The colour of an intensity: from `faint` (pale amber) at the edge to `strong` (dark red) at
 * the core, fading in from transparent so the field has no hard edge; [r, g, b, alpha 0–255].
 */
export function rampColor(
  intensity: number,
  faint: Rgb,
  strong: Rgb,
): [number, number, number, number] {
  const t = Math.min(1, Math.max(0, intensity))
  if (t < VISIBLE_FROM) return [0, 0, 0, 0]
  const mix = (i: number) => Math.round(faint[i]! + (strong[i]! - faint[i]!) * t)
  const alpha = Math.round(255 * Math.min(MAX_ALPHA, 1.15 * t ** 1.2))
  return [mix(0), mix(1), mix(2), alpha]
}
