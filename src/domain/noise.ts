/**
 * DOMAIN — the relative noise field. Placeholder levels, not measurements; a relative density,
 * not a regulatory contour.
 *
 * 1. Each aircraft gets a placeholder level in dB(A): its ICAO type code when the table knows it,
 *    else its ADS-B emitter category, else UNKNOWN_DB.
 * 2. Its kernel weight rises with that level (10^(dB/10), relative to REFERENCE_DB) and falls
 *    with altitude ((H / (H + altitude))², H = ALTITUDE_SCALE_FT).
 * 3. It contributes at its position and along a short stretch of its track behind it
 *    (TRAIL_S seconds, extrapolated from speed, track and vertical rate), fading with age.
 * 4. Every source spreads as a Gaussian of KERNEL_SIGMA_KM over a grid; the sum is the field,
 *    placed on a fixed log scale (FIELD_FLOOR..FIELD_TOP), not one normalised to each frame.
 * Sample and live traffic go through the same functions.
 */
import type { GeoWindow, LatLon } from '@/domain/airport'
import type { Aircraft } from '@/domain/aircraft'

/** The level used when neither the type code nor the emitter category is known. */
export const UNKNOWN_DB = 80
/** The level whose kernel weight is 1. */
export const REFERENCE_DB = 80
/** At this altitude the kernel weight is a quarter of its ground value. */
export const ALTITUDE_SCALE_FT = 2000
/** The Gaussian kernel's standard deviation. */
export const KERNEL_SIGMA_KM = 1.5
/** How far back along its track an aircraft contributes. */
export const TRAIL_S = 90
/** Points along that stretch, the position excluded. */
export const TRAIL_STEPS = 6
/** Field values at or under this are not drawn. */
export const FIELD_FLOOR = 0.15
/** Field values at or over this take the strongest color (about the bundled sample's peak). */
export const FIELD_TOP = 6

export const KM_PER_DEG_LAT = 110.574
const KM_PER_DEG_LON_EQUATOR = 111.32
const M_PER_NM = 1852

export interface NoiseLevel {
  label: string
  db: number
}

/** ADS-B emitter categories (OpenSky's numbering), with a placeholder dB(A) where it flies. */
export const CATEGORY_LEVELS: Record<number, NoiseLevel> = {
  2: { label: 'Light (< 7 t)', db: 70 },
  3: { label: 'Small (7–34 t)', db: 77 },
  4: { label: 'Large (34–136 t)', db: 85 },
  5: { label: 'High vortex large (B757)', db: 87 },
  6: { label: 'Heavy (> 136 t)', db: 92 },
  7: { label: 'High performance', db: 94 },
  8: { label: 'Rotorcraft', db: 82 },
  9: { label: 'Glider', db: 55 },
  12: { label: 'Ultralight', db: 65 },
  14: { label: 'Drone', db: 60 },
}

/** Common ICAO type codes at Brussels, with a placeholder dB(A). */
export const TYPE_LEVELS: Record<string, NoiseLevel> = {
  A20N: { label: 'Airbus A320neo', db: 82 },
  A319: { label: 'Airbus A319', db: 84 },
  A320: { label: 'Airbus A320', db: 85 },
  A321: { label: 'Airbus A321', db: 86 },
  A333: { label: 'Airbus A330-300', db: 90 },
  A359: { label: 'Airbus A350-900', db: 88 },
  AT76: { label: 'ATR 72-600', db: 78 },
  B38M: { label: 'Boeing 737 MAX 8', db: 83 },
  B738: { label: 'Boeing 737-800', db: 86 },
  B744: { label: 'Boeing 747-400', db: 95 },
  B748: { label: 'Boeing 747-8', db: 93 },
  B763: { label: 'Boeing 767-300', db: 90 },
  B77W: { label: 'Boeing 777-300ER', db: 92 },
  BCS3: { label: 'Airbus A220-300', db: 80 },
  C172: { label: 'Cessna 172', db: 68 },
  DH8D: { label: 'Dash 8-400', db: 79 },
  E190: { label: 'Embraer 190', db: 82 },
}

export type LevelBasis = 'type' | 'category' | 'unknown'

/** The placeholder level of one aircraft, and what it was read from. */
export function noiseLevel(
  aircraft: Pick<Aircraft, 'typeCode' | 'category'>,
): NoiseLevel & { basis: LevelBasis } {
  const byType = aircraft.typeCode ? TYPE_LEVELS[aircraft.typeCode.toUpperCase()] : undefined
  if (byType) return { ...byType, basis: 'type' }
  const byCategory = aircraft.category === null ? undefined : CATEGORY_LEVELS[aircraft.category]
  if (byCategory) return { ...byCategory, basis: 'category' }
  return { label: 'Unknown', db: UNKNOWN_DB, basis: 'unknown' }
}

/** The kernel weight of a source: rises with its level, falls with its altitude. */
export function kernelWeight(db: number, altitudeFt: number): number {
  const height = ALTITUDE_SCALE_FT / (ALTITUDE_SCALE_FT + Math.max(0, altitudeFt))
  return 10 ** ((db - REFERENCE_DB) / 10) * height * height
}

/** A point of the field's input: where, and how much. */
export interface NoiseSource {
  position: LatLon
  weight: number
}

/** `distanceKm` away from `from` along `bearingDeg` (flat-earth, fine over a few km). */
export function offset(from: LatLon, bearingDeg: number, distanceKm: number): LatLon {
  const rad = (bearingDeg * Math.PI) / 180
  const kmPerDegLon = KM_PER_DEG_LON_EQUATOR * Math.cos((from[0] * Math.PI) / 180)
  return [
    from[0] + (distanceKm * Math.cos(rad)) / KM_PER_DEG_LAT,
    from[1] + (distanceKm * Math.sin(rad)) / kmPerDegLon,
  ]
}

/**
 * The aircraft's sources: its position, then TRAIL_STEPS points back along its track (where it
 * was, and how high, extrapolated), each fading with age. An aircraft on the ground, or without
 * an altitude, contributes nothing.
 */
export function noiseSources(aircraft: Aircraft): NoiseSource[] {
  if (aircraft.onGround || aircraft.altitudeFt === null) return []
  const { db } = noiseLevel(aircraft)
  const moving = aircraft.speedKt !== null && aircraft.trackDeg !== null && aircraft.speedKt > 0
  const steps = moving ? TRAIL_STEPS : 0
  const shares = Array.from({ length: steps + 1 }, (_, i) => steps + 1 - i)
  const total = shares.reduce((a, b) => a + b, 0)
  return shares.map((share, i) => {
    const ageS = (TRAIL_S * i) / Math.max(1, steps)
    const back = moving
      ? offset(
          aircraft.position,
          aircraft.trackDeg! + 180,
          (aircraft.speedKt! * M_PER_NM * ageS) / 3_600_000,
        )
      : aircraft.position
    const altitude = aircraft.altitudeFt! - ((aircraft.verticalRateFpm ?? 0) * ageS) / 60
    return { position: back, weight: (kernelWeight(db, altitude) * share) / total }
  })
}

export interface NoiseField {
  window: GeoWindow
  cols: number
  rows: number
  /** Row-major; row 0 is the north edge, column 0 the west edge. Cell centres. */
  values: Float64Array
}

/** The Gaussian kernel density of `sources` over a `cols` × `rows` grid covering `window`. */
export function noiseField(
  sources: NoiseSource[],
  window: GeoWindow,
  cols: number,
  rows: number,
): NoiseField {
  const values = new Float64Array(cols * rows)
  const midLat = (window.north + window.south) / 2
  const kmPerDegLon = KM_PER_DEG_LON_EQUATOR * Math.cos((midLat * Math.PI) / 180)
  const cellLat = (window.north - window.south) / rows
  const cellLon = (window.east - window.west) / cols
  const reachKm = 3 * KERNEL_SIGMA_KM
  const twoSigma2 = 2 * KERNEL_SIGMA_KM * KERNEL_SIGMA_KM
  for (const { position, weight } of sources) {
    if (weight <= 0) continue
    const [lat, lon] = position
    const r0 = Math.max(0, Math.floor((window.north - lat - reachKm / KM_PER_DEG_LAT) / cellLat))
    const r1 = Math.min(
      rows - 1,
      Math.ceil((window.north - lat + reachKm / KM_PER_DEG_LAT) / cellLat),
    )
    const c0 = Math.max(0, Math.floor((lon - window.west - reachKm / kmPerDegLon) / cellLon))
    const c1 = Math.min(cols - 1, Math.ceil((lon - window.west + reachKm / kmPerDegLon) / cellLon))
    for (let r = r0; r <= r1; r++) {
      const dy = (window.north - (r + 0.5) * cellLat - lat) * KM_PER_DEG_LAT
      for (let c = c0; c <= c1; c++) {
        const dx = (window.west + (c + 0.5) * cellLon - lon) * kmPerDegLon
        values[r * cols + c]! += weight * Math.exp(-(dx * dx + dy * dy) / twoSigma2)
      }
    }
  }
  return { window, cols, rows, values }
}

/** The field of a list of aircraft: the one path for sample and live traffic. */
export function trafficField(
  aircraft: Aircraft[],
  window: GeoWindow,
  cols: number,
  rows: number,
): NoiseField {
  return noiseField(aircraft.flatMap(noiseSources), window, cols, rows)
}

/**
 * Where a field value sits on the fixed color scale: 0 (not drawn) at or under FIELD_FLOOR,
 * 1 (strongest) at or over FIELD_TOP, logarithmic in between.
 */
export function fieldLevel(value: number): number {
  if (!(value > FIELD_FLOOR)) return 0
  if (value >= FIELD_TOP) return 1
  return Math.log(value / FIELD_FLOOR) / Math.log(FIELD_TOP / FIELD_FLOOR)
}

/** The field's grid over STUDY_WINDOW: cells of roughly half a kilometre. */
export const FIELD_COLS = 140
export const FIELD_ROWS = 110
