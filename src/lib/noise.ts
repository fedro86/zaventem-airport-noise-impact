import type { Aircraft, TrackPoint } from './opensky'

/*
 * Placeholder noise levels. These are NOT measurements: they are round, plausible
 * dB(A) figures per aircraft class, used only to weight a relative density field.
 */

export interface NoiseClass {
  label: string
  db: number | null
}

/** ADS-B emitter category (as returned by OpenSky `extended=1`) → placeholder dB(A). */
export const CATEGORY_NOISE: Record<number, NoiseClass> = {
  0: { label: 'No information', db: 80 },
  1: { label: 'No ADS-B category', db: 80 },
  2: { label: 'Light (< 7 t)', db: 68 },
  3: { label: 'Small (7–34 t)', db: 76 },
  4: { label: 'Large (34–136 t)', db: 84 },
  5: { label: 'High-vortex large (B757)', db: 87 },
  6: { label: 'Heavy (> 136 t)', db: 92 },
  7: { label: 'High performance', db: 90 },
  8: { label: 'Rotorcraft', db: 80 },
  9: { label: 'Glider', db: null },
  10: { label: 'Lighter-than-air', db: null },
  11: { label: 'Parachutist', db: null },
  12: { label: 'Ultralight', db: 62 },
  13: { label: 'Reserved', db: 80 },
  14: { label: 'UAV', db: 60 },
  15: { label: 'Space vehicle', db: null },
  16: { label: 'Surface: emergency', db: null },
  17: { label: 'Surface: service', db: null },
  18: { label: 'Point obstacle', db: null },
  19: { label: 'Cluster obstacle', db: null },
  20: { label: 'Line obstacle', db: null }
}

/** Common ICAO type designators at EBBR → placeholder dB(A). Takes precedence over category. */
export const TYPE_NOISE: Record<string, number> = {
  C172: 68,
  PC12: 72,
  C56X: 76,
  AT76: 76,
  DH8D: 78,
  E290: 78,
  E190: 80,
  E195: 80,
  CRJ9: 80,
  A20N: 80,
  A21N: 81,
  B38M: 81,
  A319: 82,
  A320: 83,
  B737: 83,
  A321: 84,
  B738: 84,
  B752: 87,
  A359: 87,
  B788: 88,
  B789: 88,
  A332: 89,
  A333: 89,
  B763: 89,
  B772: 91,
  B77W: 92,
  B748: 93,
  B744: 95
}

/** Used when neither type code nor category is known. */
export const DEFAULT_DB = 80
/** Taxiing aircraft are counted, but quieter than in flight. */
export const GROUND_DB_OFFSET = -8

export interface NoiseLevel {
  db: number
  source: 'type' | 'category' | 'default'
}

/** Placeholder level for an aircraft, or null when it should not contribute (gliders, vehicles…). */
export function noiseLevel(aircraft: Pick<Aircraft, 'typeCode' | 'category'>): NoiseLevel | null {
  const type = aircraft.typeCode?.trim().toUpperCase()
  if (type && TYPE_NOISE[type] !== undefined) return { db: TYPE_NOISE[type], source: 'type' }
  if (aircraft.category !== null && aircraft.category !== undefined) {
    const cls = CATEGORY_NOISE[aircraft.category]
    if (cls) return cls.db === null ? null : { db: cls.db, source: 'category' }
  }
  return { db: DEFAULT_DB, source: 'default' }
}

/* Kernel weights ------------------------------------------------------------------- */

const REFERENCE_DB = 80
/** Below this height the altitude factor is 1 (no extra boost on the ground). */
export const REFERENCE_HEIGHT_M = 300

/** Relative acoustic energy of a source: +10 dB → ×10. */
export function energyFactor(db: number): number {
  return 10 ** ((db - REFERENCE_DB) / 10)
}

/** Spherical-spreading style fall-off with height: (h0 / h)², capped at 1. */
export function altitudeFactor(altitudeM: number): number {
  const h = Math.max(REFERENCE_HEIGHT_M, Number.isFinite(altitudeM) ? altitudeM : REFERENCE_HEIGHT_M)
  return (REFERENCE_HEIGHT_M / h) ** 2
}

/** Peak weight of one kernel: rises with dB, falls with altitude. */
export function kernelWeight(db: number, altitudeM: number): number {
  return energyFactor(db) * altitudeFactor(altitudeM)
}

/** Kernel spread in metres: higher aircraft are heard over a wider, flatter area. */
export function kernelSigmaM(altitudeM: number): number {
  const h = Math.max(0, Number.isFinite(altitudeM) ? altitudeM : 0)
  return Math.min(3000, 900 + 0.5 * h)
}

/* Emitters ------------------------------------------------------------------------ */

export interface Emitter {
  lat: number
  lon: number
  weight: number
  sigmaM: number
}

/** Seconds between back-extrapolated points, and how many to add. */
export const TRACK_STEP_S = 20
export const TRACK_STEPS = 3
/** Weight multiplier per step back along the track. */
export const TRACK_DECAY = 0.7

const EARTH_R = 6_371_000

/** Move a point by a distance (m) along a bearing (deg). Small-distance approximation. */
export function offsetPoint(lat: number, lon: number, bearingDeg: number, distanceM: number): { lat: number, lon: number } {
  const b = (bearingDeg * Math.PI) / 180
  const dLat = (distanceM * Math.cos(b)) / EARTH_R
  const dLon = (distanceM * Math.sin(b)) / (EARTH_R * Math.cos((lat * Math.PI) / 180))
  return { lat: lat + (dLat * 180) / Math.PI, lon: lon + (dLon * 180) / Math.PI }
}

/**
 * The short stretch of track behind an aircraft, newest first (excluding the current
 * position). Uses recorded history when there is any, and fills up to TRACK_STEPS by
 * dead-reckoning backwards from heading, speed and vertical rate.
 */
export function trackBehind(aircraft: Aircraft): TrackPoint[] {
  const recorded = [...aircraft.history].reverse().slice(0, TRACK_STEPS)
  if (recorded.length >= TRACK_STEPS) return recorded
  if (aircraft.velocity === null || aircraft.track === null || aircraft.velocity < 1) return recorded

  const anchor = recorded[recorded.length - 1] ?? { lat: aircraft.lat, lon: aircraft.lon, altitude: aircraft.altitude }
  const points = [...recorded]
  const vr = aircraft.verticalRate ?? 0
  for (let i = 1; points.length < TRACK_STEPS; i++) {
    const dt = TRACK_STEP_S * i
    const p = offsetPoint(anchor.lat, anchor.lon, aircraft.track + 180, aircraft.velocity * dt)
    points.push({ ...p, altitude: aircraft.onGround ? 0 : Math.max(0, anchor.altitude - vr * dt) })
  }
  return points
}

/** Turn aircraft (live or sample, same path) into weighted Gaussian kernels. */
export function buildEmitters(aircraft: Aircraft[]): Emitter[] {
  const emitters: Emitter[] = []
  for (const a of aircraft) {
    const level = noiseLevel(a)
    if (!level) continue
    // Parked aircraft with transponders on are not counted; taxiing ones are, quieter.
    if (a.onGround && (a.velocity === null || a.velocity < 3)) continue
    const db = level.db + (a.onGround ? GROUND_DB_OFFSET : 0)

    const points: TrackPoint[] = [{ lat: a.lat, lon: a.lon, altitude: a.altitude }, ...trackBehind(a)]
    points.forEach((p, i) => {
      emitters.push({
        lat: p.lat,
        lon: p.lon,
        weight: kernelWeight(db, p.altitude) * TRACK_DECAY ** i,
        sigmaM: kernelSigmaM(p.altitude)
      })
    })
  }
  return emitters
}

/* Density grid --------------------------------------------------------------------- */

export interface GridSpec {
  width: number
  height: number
  /** pixel size of one grid cell */
  cell: number
  /** metres per pixel at the map centre */
  metersPerPixel: number
  project: (lat: number, lon: number) => { x: number, y: number }
}

export interface DensityGrid {
  cols: number
  rows: number
  cell: number
  values: Float32Array
  max: number
}

/** Sum the Gaussian kernels of all emitters on a screen-aligned grid. */
export function computeDensityGrid(emitters: Emitter[], spec: GridSpec): DensityGrid {
  const cols = Math.max(1, Math.ceil(spec.width / spec.cell))
  const rows = Math.max(1, Math.ceil(spec.height / spec.cell))
  const values = new Float32Array(cols * rows)
  let max = 0

  for (const e of emitters) {
    if (!(e.weight > 0)) continue
    const { x, y } = spec.project(e.lat, e.lon)
    const sigmaPx = e.sigmaM / spec.metersPerPixel
    const reach = sigmaPx * 3
    const c0 = Math.max(0, Math.floor((x - reach) / spec.cell))
    const c1 = Math.min(cols - 1, Math.ceil((x + reach) / spec.cell))
    const r0 = Math.max(0, Math.floor((y - reach) / spec.cell))
    const r1 = Math.min(rows - 1, Math.ceil((y + reach) / spec.cell))
    if (c0 > c1 || r0 > r1) continue
    const inv2s2 = 1 / (2 * sigmaPx * sigmaPx)
    for (let r = r0; r <= r1; r++) {
      const dy = (r + 0.5) * spec.cell - y
      for (let c = c0; c <= c1; c++) {
        const dx = (c + 0.5) * spec.cell - x
        const idx = r * cols + c
        const v = values[idx]! + e.weight * Math.exp(-(dx * dx + dy * dy) * inv2s2)
        values[idx] = v
        if (v > max) max = v
      }
    }
  }
  return { cols, rows, cell: spec.cell, values, max }
}

/* Colour ramp ---------------------------------------------------------------------- */

/** log10 density range mapped onto the colour ramp (fixed, so frames are comparable). */
export const LOG_MIN = -2.1
export const LOG_MAX = 1.2

export function densityToLevel(value: number): number {
  if (!(value > 0)) return 0
  const t = (Math.log10(value) - LOG_MIN) / (LOG_MAX - LOG_MIN)
  return Math.min(1, Math.max(0, t))
}

/** Pale amber (faint) → orange → red → dark red (strong). [t, r, g, b, alpha] */
export const RAMP: Array<[number, number, number, number, number]> = [
  [0, 255, 236, 179, 0],
  [0.18, 255, 224, 150, 0.22],
  [0.4, 251, 170, 76, 0.42],
  [0.65, 226, 76, 40, 0.58],
  [0.85, 170, 20, 24, 0.7],
  [1, 105, 6, 14, 0.8]
]

export function rampColor(level: number): [number, number, number, number] {
  const t = Math.min(1, Math.max(0, level))
  for (let i = 1; i < RAMP.length; i++) {
    const hi = RAMP[i]!
    if (t <= hi[0]) {
      const lo = RAMP[i - 1]!
      const f = (t - lo[0]) / (hi[0] - lo[0])
      return [
        Math.round(lo[1] + (hi[1] - lo[1]) * f),
        Math.round(lo[2] + (hi[2] - lo[2]) * f),
        Math.round(lo[3] + (hi[3] - lo[3]) * f),
        lo[4] + (hi[4] - lo[4]) * f
      ]
    }
  }
  const last = RAMP[RAMP.length - 1]!
  return [last[1], last[2], last[3], last[4]]
}

export function rampCss(level: number): string {
  const [r, g, b] = rampColor(level)
  return `rgb(${r} ${g} ${b})`
}
