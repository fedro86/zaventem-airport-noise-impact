import { resolveNoiseEstimate, type NoiseEstimate } from './noiseTable'

export interface TrackPoint {
  lat: number
  lon: number
  altitudeM: number | null
  timestampMs?: number
}

export interface AircraftRecord {
  icao24: string
  callsign: string
  originCountry: string
  lat: number
  lon: number
  altitudeM: number | null
  onGround: boolean
  velocityMs: number | null
  headingDeg: number | null
  verticalRateMs: number | null
  emitterCategory: number | null
  icaoType?: string | null
  /**
   * Optional ordered track history from oldest point to most recent position.
   * Used identically for sample tracks and accumulated live positions.
   */
  track?: TrackPoint[]
}

export interface KernelSample {
  lat: number
  lon: number
  altitudeM: number | null
  weight: number
  dbA: number
  recency: number
  icao24: string
}

export interface RgbaColor {
  r: number
  g: number
  b: number
  a: number
}

export const NOISE_FIELD_DISCLAIMER =
  'Relative Gaussian kernel density field — illustrates comparative traffic exposure, not a regulatory Lden/Lnight noise contour.'

export const DEFAULT_KERNEL_SIGMA_KM = 1.05

const DB_REFERENCE = 75
const DB_SCALE = 22
const ALTITUDE_HALF_HEIGHT_M = 480
const DEFAULT_UNKNOWN_ALTITUDE_M = 1200
const EARTH_RADIUS_KM = 6371
const MAX_BACKPROJECT_KM = 4.2
const BACKPROJECT_DURATION_S = 42
const TRACK_RESAMPLE_STEPS = 6
const MAX_TRACK_STRETCH_KM = 5.5

/**
 * Decibel weight rises strictly monotonically with placeholder dB(A).
 */
export function computeDbWeight(dbA: number): number {
  const clampedDb = Math.max(45, Math.min(105, dbA))
  return Math.pow(10, (clampedDb - DB_REFERENCE) / DB_SCALE)
}

/**
 * Altitude attenuation falls strictly monotonically with altitude above ground.
 * Grounded aircraft receive a reduced taxi/run-up factor so airborne departures
 * and approaches at low altitude dominate the corridor field while apron presence remains visible.
 */
export function computeAltitudeAttenuation(
  altitudeM: number | null,
  onGround = false
): number {
  if (onGround) {
    return 0.42
  }
  const safeAlt = Math.max(0, altitudeM ?? DEFAULT_UNKNOWN_ALTITUDE_M)
  const ratio = safeAlt / ALTITUDE_HALF_HEIGHT_M
  return 1 / (1 + ratio * ratio)
}

/**
 * Combined weight for a single Gaussian kernel point.
 * `recency` is in [0, 1] where 1.0 is the aircraft's current position and 0.0 is the oldest tail point.
 */
export function computeKernelWeight(params: {
  dbA: number
  altitudeM: number | null
  onGround?: boolean
  recency?: number
}): number {
  const recency = Math.max(0, Math.min(1, params.recency ?? 1))
  const recencyFactor = 0.28 + 0.72 * recency * recency
  return (
    computeDbWeight(params.dbA) *
    computeAltitudeAttenuation(params.altitudeM, params.onGround ?? false) *
    recencyFactor
  )
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = Math.PI / 180
  const dLat = (lat2 - lat1) * toRad
  const dLon = (lon2 - lon1) * toRad
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) *
      Math.cos(lat2 * toRad) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function destinationPoint(
  lat: number,
  lon: number,
  bearingDeg: number,
  distanceKm: number
): { lat: number; lon: number } {
  const toRad = Math.PI / 180
  const toDeg = 180 / Math.PI
  const bearing = bearingDeg * toRad
  const lat1 = lat * toRad
  const lon1 = lon * toRad
  const angDist = distanceKm / EARTH_RADIUS_KM

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angDist) +
      Math.cos(lat1) * Math.sin(angDist) * Math.cos(bearing)
  )
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angDist) * Math.cos(lat1),
      Math.cos(angDist) - Math.sin(lat1) * Math.sin(lat2)
    )

  return {
    lat: lat2 * toDeg,
    lon: lon2 * toDeg
  }
}

/**
 * Extracts or synthesizes a short trailing track stretch for an aircraft.
 * Both sample tracks and live positions flow through this exact function:
 * - If real track points exist (sample data or accumulated live polls), trims to a short recent stretch
 *   and resamples evenly along the path.
 * - If only a single airborne fix is available with heading and speed, back-projects a short trailing
 *   stretch along the reverse heading.
 */
export function resolveTrackStretch(aircraft: AircraftRecord): TrackPoint[] {
  const currentPoint: TrackPoint = {
    lat: aircraft.lat,
    lon: aircraft.lon,
    altitudeM: aircraft.onGround ? 0 : aircraft.altitudeM
  }

  if (aircraft.onGround) {
    return [currentPoint]
  }

  const rawPoints = (aircraft.track ?? []).filter(
    p => Number.isFinite(p.lat) && Number.isFinite(p.lon)
  )

  // Ensure the track ends at the current position
  const ordered: TrackPoint[] = [...rawPoints]
  const last = ordered[ordered.length - 1]
  if (
    !last ||
    haversineDistanceKm(last.lat, last.lon, currentPoint.lat, currentPoint.lon) > 0.03
  ) {
    ordered.push(currentPoint)
  }

  if (ordered.length >= 2) {
    // Walk backwards from current position up to MAX_TRACK_STRETCH_KM
    const trimmed: TrackPoint[] = [ordered[ordered.length - 1]!]
    let accumulatedKm = 0

    for (let i = ordered.length - 2; i >= 0; i--) {
      const nextPt = ordered[i + 1]!
      const prevPt = ordered[i]!
      const segKm = haversineDistanceKm(prevPt.lat, prevPt.lon, nextPt.lat, nextPt.lon)
      if (segKm <= 0.001) continue
      if (accumulatedKm + segKm <= MAX_TRACK_STRETCH_KM) {
        trimmed.unshift(prevPt)
        accumulatedKm += segKm
      } else {
        const remaining = MAX_TRACK_STRETCH_KM - accumulatedKm
        const frac = Math.max(0, Math.min(1, remaining / segKm))
        const interpLat = nextPt.lat + (prevPt.lat - nextPt.lat) * frac
        const interpLon = nextPt.lon + (prevPt.lon - nextPt.lon) * frac
        const interpAlt =
          nextPt.altitudeM != null && prevPt.altitudeM != null
            ? nextPt.altitudeM + (prevPt.altitudeM - nextPt.altitudeM) * frac
            : (nextPt.altitudeM ?? prevPt.altitudeM)
        trimmed.unshift({ lat: interpLat, lon: interpLon, altitudeM: interpAlt })
        break
      }
    }

    return resamplePolyline(trimmed, TRACK_RESAMPLE_STEPS)
  }

  // Single airborne position: synthesize a short trailing stretch from reverse heading & speed
  if (
    aircraft.headingDeg != null &&
    Number.isFinite(aircraft.headingDeg) &&
    aircraft.velocityMs != null &&
    Number.isFinite(aircraft.velocityMs) &&
    aircraft.velocityMs > 15
  ) {
    const distanceKm = Math.min(
      MAX_BACKPROJECT_KM,
      Math.max(0.8, (aircraft.velocityMs * BACKPROJECT_DURATION_S) / 1000)
    )
    const reverseHeading = (aircraft.headingDeg + 180) % 360
    const verticalRate = aircraft.verticalRateMs ?? 0
    const points: TrackPoint[] = []

    for (let i = TRACK_RESAMPLE_STEPS - 1; i >= 1; i--) {
      const frac = i / (TRACK_RESAMPLE_STEPS - 1)
      const pt = destinationPoint(aircraft.lat, aircraft.lon, reverseHeading, distanceKm * frac)
      const elapsedS = BACKPROJECT_DURATION_S * frac
      const estAlt =
        aircraft.altitudeM != null
          ? Math.max(30, aircraft.altitudeM - verticalRate * elapsedS)
          : null
      points.push({ lat: pt.lat, lon: pt.lon, altitudeM: estAlt })
    }
    points.push(currentPoint)
    return points
  }

  return [currentPoint]
}

function resamplePolyline(points: TrackPoint[], targetCount: number): TrackPoint[] {
  if (points.length <= 1 || targetCount <= 1) return points

  const cumulative: number[] = [0]
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!
    const curr = points[i]!
    cumulative.push(cumulative[i - 1]! + haversineDistanceKm(prev.lat, prev.lon, curr.lat, curr.lon))
  }

  const totalLength = cumulative[cumulative.length - 1]!
  if (totalLength <= 0.001) {
    return [points[points.length - 1]!]
  }

  const result: TrackPoint[] = []
  for (let s = 0; s < targetCount; s++) {
    const targetDist = (totalLength * s) / (targetCount - 1)
    let segIdx = 0
    while (segIdx < cumulative.length - 2 && cumulative[segIdx + 1]! < targetDist) {
      segIdx++
    }
    const segStart = cumulative[segIdx]!
    const segEnd = cumulative[segIdx + 1]!
    const segLen = segEnd - segStart
    const t = segLen > 0 ? Math.max(0, Math.min(1, (targetDist - segStart) / segLen)) : 0
    const p0 = points[segIdx]!
    const p1 = points[segIdx + 1]!

    const altitudeM =
      p0.altitudeM != null && p1.altitudeM != null
        ? p0.altitudeM + (p1.altitudeM - p0.altitudeM) * t
        : (p1.altitudeM ?? p0.altitudeM)

    result.push({
      lat: p0.lat + (p1.lat - p0.lat) * t,
      lon: p0.lon + (p1.lon - p0.lon) * t,
      altitudeM
    })
  }

  return result
}

export interface WeightedAircraft {
  aircraft: AircraftRecord
  noise: NoiseEstimate
  peakWeight: number
  trackStretch: TrackPoint[]
}

export function analyzeAircraftNoise(aircraft: AircraftRecord): WeightedAircraft {
  const noise = resolveNoiseEstimate({
    icaoType: aircraft.icaoType,
    emitterCategory: aircraft.emitterCategory
  })
  const trackStretch = resolveTrackStretch(aircraft)
  const peakWeight = computeKernelWeight({
    dbA: noise.dbA,
    altitudeM: aircraft.altitudeM,
    onGround: aircraft.onGround,
    recency: 1
  })
  return {
    aircraft,
    noise,
    peakWeight,
    trackStretch
  }
}

/**
 * Generates Gaussian kernel samples for a single aircraft (position + short track stretch).
 * Trail contributions are normalized by track count so multi-point tracks do not artificially
 * inflate density relative to single-point fixes.
 */
export function buildAircraftKernelSamples(aircraft: AircraftRecord): KernelSample[] {
  const { noise, trackStretch } = analyzeAircraftNoise(aircraft)
  const count = trackStretch.length
  const normalization = count > 1 ? 1 / (1 + (count - 1) * 0.42) : 1

  return trackStretch.map((pt, index) => {
    const recency = count === 1 ? 1 : index / (count - 1)
    const rawWeight = computeKernelWeight({
      dbA: noise.dbA,
      altitudeM: pt.altitudeM,
      onGround: aircraft.onGround,
      recency
    })
    return {
      lat: pt.lat,
      lon: pt.lon,
      altitudeM: pt.altitudeM,
      weight: rawWeight * normalization,
      dbA: noise.dbA,
      recency,
      icao24: aircraft.icao24
    }
  })
}

export function buildFieldSamples(aircraftList: readonly AircraftRecord[]): KernelSample[] {
  const samples: KernelSample[] = []
  for (const aircraft of aircraftList) {
    samples.push(...buildAircraftKernelSamples(aircraft))
  }
  return samples
}

export function evaluateGaussianKernel(
  distanceSq: number,
  sigma: number
): number {
  if (sigma <= 0) return 0
  return Math.exp(-distanceSq / (2 * sigma * sigma))
}

interface ColorStop {
  t: number
  r: number
  g: number
  b: number
  a: number
}

/**
 * Color ramp from transparent -> pale amber (fading outer edge) -> warm amber ->
 * vermilion -> crimson -> dark red (intense core near the airport).
 */
const COLOR_STOPS: readonly ColorStop[] = [
  { t: 0.0, r: 254, g: 243, b: 199, a: 0 },
  { t: 0.08, r: 253, g: 230, b: 138, a: 38 },
  { t: 0.22, r: 252, g: 211, b: 77, a: 96 },
  { t: 0.42, r: 245, g: 158, b: 11, a: 148 },
  { t: 0.64, r: 220, g: 68, b: 28, a: 188 },
  { t: 0.84, r: 168, g: 24, b: 24, a: 218 },
  { t: 1.0, r: 115, g: 12, b: 18, a: 236 }
]

export function intensityToColor(intensity: number): RgbaColor {
  const t = Math.max(0, Math.min(1, intensity))
  if (t <= 0.015) {
    return { r: 254, g: 243, b: 199, a: 0 }
  }

  for (let i = 1; i < COLOR_STOPS.length; i++) {
    const prev = COLOR_STOPS[i - 1]!
    const next = COLOR_STOPS[i]!
    if (t <= next.t) {
      const localT = (t - prev.t) / (next.t - prev.t)
      return {
        r: Math.round(prev.r + (next.r - prev.r) * localT),
        g: Math.round(prev.g + (next.g - prev.g) * localT),
        b: Math.round(prev.b + (next.b - prev.b) * localT),
        a: Math.round(prev.a + (next.a - prev.a) * localT)
      }
    }
  }

  const last = COLOR_STOPS[COLOR_STOPS.length - 1]!
  return { r: last.r, g: last.g, b: last.b, a: last.a }
}
