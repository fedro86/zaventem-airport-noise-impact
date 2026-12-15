/**
 * Gaussian kernel density field for relative aircraft noise visualization.
 *
 * The exact same functions run on bundled sample tracks and on live OpenSky aircraft positions.
 * Each aircraft contributes its current position plus a short stretch of its track. Kernel weight
 * rises with the aircraft's placeholder dB(A) level and falls with altitude so intensity peaks
 * near the airport (dark red) and fades outward (pale amber).
 */
import { estimateAircraftNoise } from './noiseTable'
import type { AircraftState, KernelSample } from './types'

const METERS_PER_DEG_LAT = 111_320
const DEG_TO_RAD = Math.PI / 180

/** Reference decibel baseline for relative kernel weighting. */
const REF_DBA = 78
/** Acoustic-style slope: every +10 dB roughly triples relative weight without exploding dynamic range. */
const DB_WEIGHT_STEP = 12
/** Characteristic altitude (meters) where altitude attenuation halves. */
const ALTITUDE_HALF_SCALE_M = 750
/** Floor altitude (meters) to avoid division blow-ups for aircraft near runway threshold. */
const MIN_EFFECTIVE_ALTITUDE_M = 80
/** Maximum altitude (meters) above which aircraft contribute negligible surface impact. */
const MAX_CONTRIBUTION_ALTITUDE_M = 11_000

/**
 * Computes the relative kernel weight for an aircraft point.
 * - Strictly increases with placeholder `dbA`.
 * - Strictly decreases with `altitudeM`.
 * - Grounded aircraft parked/taxiing get a modest reduced weight unless climbing/rolling,
 *   while low airborne departures/approaches near EBBR receive the strongest weights.
 */
export function computeKernelWeight(
  dbA: number,
  altitudeM: number | null,
  options: { onGround?: boolean; recency?: number } = {},
): number {
  const safeDb = Number.isFinite(dbA) ? dbA : REF_DBA
  const recency = Math.max(0.1, Math.min(1, options.recency ?? 1))

  // Monotonically rising with placeholder dB(A)
  const acousticFactor = 2 ** ((safeDb - REF_DBA) / DB_WEIGHT_STEP)

  if (options.onGround) {
    return acousticFactor * 0.45 * recency
  }

  const rawAlt = altitudeM !== null && Number.isFinite(altitudeM) ? altitudeM : 1500
  if (rawAlt >= MAX_CONTRIBUTION_ALTITUDE_M) {
    return acousticFactor * 0.02 * recency
  }

  const effectiveAlt = Math.max(MIN_EFFECTIVE_ALTITUDE_M, rawAlt)
  // Smooth inverse-square-like falloff with altitude
  const altitudeRatio = effectiveAlt / ALTITUDE_HALF_SCALE_M
  const altitudeAttenuation = 1 / (1 + altitudeRatio * altitudeRatio)

  return acousticFactor * altitudeAttenuation * recency
}

/**
 * Projects a short trailing track backwards along an aircraft's heading and speed when
 * historical points are unavailable (e.g. a single live OpenSky snapshot).
 */
export function buildShortTrackSamples(
  aircraft: AircraftState,
  maxTrailPoints = 5,
  stepSeconds = 12,
): KernelSample[] {
  const { dbA } = estimateAircraftNoise({
    typeCode: aircraft.typeCode,
    category: aircraft.category,
  })

  // Use recorded track points if we have more than one; otherwise synthesize a short trailing stretch
  const rawPoints: Array<{ lat: number; lon: number; altitudeM: number | null }> = []

  if (aircraft.track.length > 1) {
    const recent = aircraft.track.slice(-maxTrailPoints)
    for (const pt of recent) {
      rawPoints.push({ lat: pt.lat, lon: pt.lon, altitudeM: pt.altitudeM })
    }
  } else {
    const heading = aircraft.trueTrackDeg
    const speed = aircraft.velocityMs
    const cosLat = Math.max(0.2, Math.cos(aircraft.lat * DEG_TO_RAD))

    if (
      !aircraft.onGround &&
      heading !== null &&
      Number.isFinite(heading) &&
      speed !== null &&
      Number.isFinite(speed) &&
      speed > 20
    ) {
      // Heading points forward; project backwards (heading + 180)
      const backRad = ((heading + 180) % 360) * DEG_TO_RAD
      const vRate = aircraft.verticalRateMs ?? 0
      const baseAlt = aircraft.altitudeM ?? 1000

      for (let step = maxTrailPoints - 1; step >= 1; step--) {
        const dt = step * stepSeconds
        const distM = speed * dt
        const dLat = (distM * Math.cos(backRad)) / METERS_PER_DEG_LAT
        const dLon = (distM * Math.sin(backRad)) / (METERS_PER_DEG_LAT * cosLat)
        const pastAlt = Math.max(MIN_EFFECTIVE_ALTITUDE_M, baseAlt - vRate * dt)
        rawPoints.push({
          lat: aircraft.lat + dLat,
          lon: aircraft.lon + dLon,
          altitudeM: pastAlt,
        })
      }
    }

    rawPoints.push({
      lat: aircraft.lat,
      lon: aircraft.lon,
      altitudeM: aircraft.altitudeM,
    })
  }

  const count = rawPoints.length
  return rawPoints.map((pt, idx) => {
    // Newest point (last) has recency 1.0, oldest point decays to ~0.35
    const progress = count === 1 ? 1 : idx / (count - 1)
    const recency = 0.35 + 0.65 * progress
    const weight = computeKernelWeight(dbA, pt.altitudeM, {
      onGround: aircraft.onGround,
      recency,
    })
    return {
      lat: pt.lat,
      lon: pt.lon,
      weight,
      dbA,
      altitudeM: pt.altitudeM ?? 1500,
      recency,
    }
  })
}

/**
 * Builds the full flat list of weighted Gaussian kernel samples for a fleet of aircraft.
 */
export function buildNoiseKernelSamples(aircraftList: AircraftState[]): KernelSample[] {
  const samples: KernelSample[] = []
  for (const aircraft of aircraftList) {
    samples.push(...buildShortTrackSamples(aircraft))
  }
  return samples
}

export interface KernelColorStop {
  t: number
  r: number
  g: number
  b: number
  a: number
}

/**
 * Relative field ramp: transparent -> pale amber (fading edge) -> warm orange -> crimson -> dark red (core).
 */
export const NOISE_COLOR_STOPS: KernelColorStop[] = [
  { t: 0.0, r: 254, g: 243, b: 199, a: 0 },
  { t: 0.14, r: 253, g: 224, b: 138, a: 95 },
  { t: 0.34, r: 245, g: 158, b: 11, a: 155 },
  { t: 0.58, r: 220, g: 38, b: 38, a: 195 },
  { t: 0.8, r: 159, g: 12, b: 22, a: 225 },
  { t: 1.0, r: 109, g: 4, b: 16, a: 245 },
]

/**
 * Maps normalized field intensity in [0, 1] to RGBA [0..255] along the pale-amber -> dark-red ramp.
 */
export function sampleNoiseRamp(intensity: number): [number, number, number, number] {
  const clamped = Math.max(0, Math.min(1, intensity))
  if (clamped <= 0.02) return [0, 0, 0, 0]

  for (let i = 1; i < NOISE_COLOR_STOPS.length; i++) {
    const prev = NOISE_COLOR_STOPS[i - 1]!
    const next = NOISE_COLOR_STOPS[i]!
    if (clamped <= next.t) {
      const span = next.t - prev.t || 1
      const f = (clamped - prev.t) / span
      return [
        Math.round(prev.r + (next.r - prev.r) * f),
        Math.round(prev.g + (next.g - prev.g) * f),
        Math.round(prev.b + (next.b - prev.b) * f),
        Math.round(prev.a + (next.a - prev.a) * f),
      ]
    }
  }
  const last = NOISE_COLOR_STOPS[NOISE_COLOR_STOPS.length - 1]!
  return [last.r, last.g, last.b, last.a]
}

export interface ProjectedKernelPoint {
  x: number
  y: number
  weight: number
}

/**
 * Evaluates a 2D Gaussian kernel density field on a coarse grid (`gridWidth x gridHeight`),
 * returning normalized values in [0, 1].
 * Uses a soft-saturating reference scale so single low aircraft near EBBR glow dark red
 * while distant high-altitude aircraft stay pale amber.
 */
export function evaluateGaussianField(
  points: ProjectedKernelPoint[],
  gridWidth: number,
  gridHeight: number,
  sigmaPx: number,
  referencePeak = 4.2,
): Float32Array {
  const field = new Float32Array(gridWidth * gridHeight)
  if (!points.length || gridWidth <= 0 || gridHeight <= 0 || sigmaPx <= 0) return field

  const twoSigmaSq = 2 * sigmaPx * sigmaPx
  const cutoff = Math.ceil(sigmaPx * 3.2)

  for (const pt of points) {
    if (!Number.isFinite(pt.weight) || pt.weight <= 0) continue
    const minX = Math.max(0, Math.floor(pt.x - cutoff))
    const maxX = Math.min(gridWidth - 1, Math.ceil(pt.x + cutoff))
    const minY = Math.max(0, Math.floor(pt.y - cutoff))
    const maxY = Math.min(gridHeight - 1, Math.ceil(pt.y + cutoff))

    for (let y = minY; y <= maxY; y++) {
      const dy = y - pt.y
      const dy2 = dy * dy
      const rowOffset = y * gridWidth
      for (let x = minX; x <= maxX; x++) {
        const dx = x - pt.x
        const d2 = dx * dx + dy2
        field[rowOffset + x]! += pt.weight * Math.exp(-d2 / twoSigmaSq)
      }
    }
  }

  // Normalize with soft saturation (1 - exp(-v / ref)) so density smoothly builds from pale amber to dark red
  let maxVal = 0
  for (let i = 0; i < field.length; i++) {
    if (field[i]! > maxVal) maxVal = field[i]!
  }
  const scale = Math.max(referencePeak, maxVal * 0.85)
  for (let i = 0; i < field.length; i++) {
    const v = field[i]!
    field[i] = v > 0 ? 1 - Math.exp((-v / scale) * 2.2) : 0
  }

  return field
}
