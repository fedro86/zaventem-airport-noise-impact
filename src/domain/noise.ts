/**
 * DOMAIN — the relative noise model. Pure functions, no Vue, no I/O.
 *
 * Every number here is a PLACEHOLDER chosen to rank aircraft sensibly against each other, not a
 * measurement and not a certified level: the dashboard draws a relative field, not a regulatory
 * noise contour. The page says so (NoiseLegend).
 */
import type { Aircraft } from '@/domain/aircraft'
import { destination, type LatLon } from '@/domain/geo'

export type NoiseLevelSource = 'type' | 'category' | 'default'

export interface NoiseLevel {
  /** Placeholder A-weighted level, dB(A). */
  db: number
  source: NoiseLevelSource
  /** What the level was looked up from ("A320", "Heavy", ...). */
  basis: string
}

export interface CategoryLevel {
  label: string
  /** null: not a noise source (ground vehicles, obstacles, ...). */
  db: number | null
}

/** ADS-B emitter categories, numbered as OpenSky's `category` field (states/all, extended=1). */
export const CATEGORY_LEVELS: Record<number, CategoryLevel> = {
  0: { label: 'No information', db: 82 },
  1: { label: 'No ADS-B category', db: 82 },
  2: { label: 'Light (< 7 t)', db: 68 },
  3: { label: 'Small (7–34 t)', db: 76 },
  4: { label: 'Large (34–136 t)', db: 84 },
  5: { label: 'High-vortex large (B757)', db: 86 },
  6: { label: 'Heavy (> 136 t)', db: 90 },
  7: { label: 'High performance', db: 92 },
  8: { label: 'Rotorcraft', db: 80 },
  9: { label: 'Glider / sailplane', db: 50 },
  10: { label: 'Lighter-than-air', db: 55 },
  11: { label: 'Parachutist / skydiver', db: null },
  12: { label: 'Ultralight / paraglider', db: 62 },
  13: { label: 'Reserved', db: null },
  14: { label: 'Unmanned aerial vehicle', db: 55 },
  15: { label: 'Space vehicle', db: null },
  16: { label: 'Surface emergency vehicle', db: null },
  17: { label: 'Surface service vehicle', db: null },
  18: { label: 'Point obstacle', db: null },
  19: { label: 'Cluster obstacle', db: null },
  20: { label: 'Line obstacle', db: null },
}

/** Common ICAO type designators at Brussels Airport, with placeholder levels. */
export const TYPE_LEVELS: Record<string, { db: number; name: string }> = {
  C172: { db: 65, name: 'Cessna 172' },
  PC12: { db: 72, name: 'Pilatus PC-12' },
  AT76: { db: 76, name: 'ATR 72-600' },
  DH8D: { db: 77, name: 'Dash 8-400' },
  E290: { db: 79, name: 'Embraer E190-E2' },
  E190: { db: 81, name: 'Embraer 190' },
  E195: { db: 81, name: 'Embraer 195' },
  CRJ9: { db: 81, name: 'CRJ-900' },
  A20N: { db: 81, name: 'Airbus A320neo' },
  A21N: { db: 82, name: 'Airbus A321neo' },
  B38M: { db: 82, name: 'Boeing 737 MAX 8' },
  A319: { db: 83, name: 'Airbus A319' },
  A320: { db: 84, name: 'Airbus A320' },
  A321: { db: 85, name: 'Airbus A321' },
  B737: { db: 85, name: 'Boeing 737-700' },
  B738: { db: 85, name: 'Boeing 737-800' },
  B788: { db: 85, name: 'Boeing 787-8' },
  A339: { db: 85, name: 'Airbus A330-900' },
  A359: { db: 86, name: 'Airbus A350-900' },
  B789: { db: 86, name: 'Boeing 787-9' },
  A332: { db: 88, name: 'Airbus A330-200' },
  A333: { db: 88, name: 'Airbus A330-300' },
  B763: { db: 89, name: 'Boeing 767-300' },
  C130: { db: 90, name: 'Lockheed C-130' },
  B772: { db: 91, name: 'Boeing 777-200' },
  B77W: { db: 91, name: 'Boeing 777-300ER' },
  A306: { db: 92, name: 'Airbus A300-600 (cargo)' },
  B748: { db: 92, name: 'Boeing 747-8' },
  MD11: { db: 94, name: 'MD-11 (cargo)' },
  B744: { db: 95, name: 'Boeing 747-400' },
}

/** Used when neither the type nor the category is known: a mid-size airliner. */
export const DEFAULT_LEVEL_DB = 82

/**
 * The placeholder level of an aircraft: its type first, then its emitter category, then the
 * default. Returns null for categories that make no aircraft noise (ground vehicles, obstacles).
 */
export function noiseLevel(aircraft: Pick<Aircraft, 'typeCode' | 'category'>): NoiseLevel | null {
  const type = aircraft.typeCode?.trim().toUpperCase()
  const byType = type ? TYPE_LEVELS[type] : undefined
  if (type && byType) return { db: byType.db, source: 'type', basis: type }
  if (aircraft.category !== null && aircraft.category !== undefined) {
    const entry = CATEGORY_LEVELS[aircraft.category]
    if (entry) {
      if (entry.db === null) return null
      if (aircraft.category > 1) return { db: entry.db, source: 'category', basis: entry.label }
    }
  }
  return { db: DEFAULT_LEVEL_DB, source: 'default', basis: 'Unknown type' }
}

/** Reference level: an 80 dB(A) aircraft on the ground weighs 1. */
export const REFERENCE_DB = 80
/** Height (m) at which the altitude factor has halved. */
export const HALF_WEIGHT_ALTITUDE_M = 1000
/** Taxiing aircraft: engines near idle, partly screened by buildings. */
export const GROUND_FACTOR = 0.3

/**
 * Kernel weight of one aircraft position: rises with the placeholder level (×2 every +6 dB, as
 * sound pressure does) and falls with altitude (1 / (1 + (h / 1000 m)²), a smooth stand-in for
 * spreading and air absorption).
 */
export function kernelWeight(db: number, altitudeM: number | null, onGround = false): number {
  const loudness = 10 ** ((db - REFERENCE_DB) / 20)
  if (onGround) return loudness * GROUND_FACTOR
  const h = Math.max(0, altitudeM ?? 0) / HALF_WEIGHT_ALTITUDE_M
  return loudness / (1 + h * h)
}

/** Kernel spread (one standard deviation, metres): higher aircraft are heard over a wider area. */
export function kernelSigmaM(altitudeM: number | null, onGround = false): number {
  if (onGround) return 500
  return Math.min(4000, 700 + 0.6 * Math.max(0, altitudeM ?? 0))
}

export interface NoiseSource extends LatLon {
  weight: number
  sigmaM: number
}

/** The short stretch of track each aircraft contributes, behind its current position. */
export const TRACK_STEP_S = 15
export const TRACK_STEPS = 4
/** Each earlier point of the stretch counts a little less. */
export const TRACK_DECAY = 0.7
/** Sources lighter than this are dropped (high cruise traffic adds nothing visible). */
export const MIN_WEIGHT = 0.002

interface TrackPoint extends LatLon {
  altitudeM: number | null
}

/**
 * The stretch behind the aircraft: its recorded track when the source has one (the sample), else
 * a back-projection along its track angle, speed and vertical rate (live states).
 */
export function trackStretch(aircraft: Aircraft): TrackPoint[] {
  const here = { lat: aircraft.lat, lon: aircraft.lon, altitudeM: aircraft.altitudeM }
  if (aircraft.track?.length) {
    const earlier = aircraft.track.slice(-TRACK_STEPS).reverse()
    return [
      here,
      ...earlier.map((point) => ({
        lat: point.lat,
        lon: point.lon,
        altitudeM: point.altitudeM ?? aircraft.altitudeM,
      })),
    ]
  }
  const speed = aircraft.velocityMs
  if (aircraft.onGround || !speed || aircraft.trackDeg === null) return [here]
  const points: TrackPoint[] = [here]
  for (let step = 1; step <= TRACK_STEPS; step++) {
    const seconds = step * TRACK_STEP_S
    const position = destination(here, aircraft.trackDeg + 180, speed * seconds)
    const altitudeM =
      here.altitudeM === null
        ? null
        : Math.max(0, here.altitudeM - (aircraft.verticalRateMs ?? 0) * seconds)
    points.push({ ...position, altitudeM })
  }
  return points
}

/** Turns aircraft (live or sample, same path) into weighted Gaussian kernels. */
export function noiseSources(aircraft: Aircraft[]): NoiseSource[] {
  const sources: NoiseSource[] = []
  for (const plane of aircraft) {
    const level = noiseLevel(plane)
    if (!level) continue
    trackStretch(plane).forEach((point, index) => {
      const weight = kernelWeight(level.db, point.altitudeM, plane.onGround) * TRACK_DECAY ** index
      if (weight < MIN_WEIGHT) return
      sources.push({
        lat: point.lat,
        lon: point.lon,
        weight,
        sigmaM: kernelSigmaM(point.altitudeM, plane.onGround),
      })
    })
  }
  return sources
}
