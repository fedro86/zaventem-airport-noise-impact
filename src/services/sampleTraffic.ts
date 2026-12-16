/**
 * SERVICE data — a bundled sample of traffic around Brussels Airport, shown when OpenSky
 * cannot be reached or when the page is opened with `?sample=1`.
 *
 * Illustrative, not a recording: westerly operations (runway 25) with departures climbing
 * toward Brussels, arrivals over the eastern Flemish belt, a few aircraft on the ground, a
 * helicopter, a light aircraft and an overflight. Each comes with a recorded trail, so the noise
 * field runs the same path as on live data. Tested in sampleTraffic.test.ts.
 */
import type { Aircraft, TrackPoint } from '@/domain/aircraft'
import { destinationPoint, normalizeDegrees } from '@/domain/geo'

/** Runway 25R/07L threshold area and the airport reference point. */
const EBBR = { lat: 50.9014, lon: 4.4844 }

interface Seed {
  id: string
  callsign: string
  typeCode: string
  category: number
  /** Bearing and distance (km) from the airport. */
  bearing: number
  km: number
  altitudeM: number
  headingDeg: number
  speedMs: number
  verticalRateMs: number
  onGround?: boolean
}

const SEEDS: readonly Seed[] = [
  // Departures on 25R, climbing out west toward Brussels.
  {
    id: '44a8f1',
    callsign: 'BEL7AB',
    typeCode: 'A320',
    category: 4,
    bearing: 252,
    km: 3.5,
    altitudeM: 380,
    headingDeg: 245,
    speedMs: 82,
    verticalRateMs: 11,
  },
  {
    id: '44ce73',
    callsign: 'TUI2LK',
    typeCode: 'B38M',
    category: 4,
    bearing: 248,
    km: 8,
    altitudeM: 1050,
    headingDeg: 238,
    speedMs: 105,
    verticalRateMs: 12,
  },
  {
    id: '4ca9c2',
    callsign: 'RYR4KD',
    typeCode: 'B738',
    category: 4,
    bearing: 238,
    km: 14,
    altitudeM: 1900,
    headingDeg: 222,
    speedMs: 128,
    verticalRateMs: 10,
  },
  {
    id: '44d0a5',
    callsign: 'BEL3PH',
    typeCode: 'A333',
    category: 6,
    bearing: 255,
    km: 18,
    altitudeM: 2300,
    headingDeg: 268,
    speedMs: 135,
    verticalRateMs: 9,
  },
  // Arrivals on 25L, over the eastern Flemish belt.
  {
    id: '3c66b2',
    callsign: 'DLH4UA',
    typeCode: 'A20N',
    category: 4,
    bearing: 66,
    km: 5,
    altitudeM: 290,
    headingDeg: 245,
    speedMs: 72,
    verticalRateMs: -3.6,
  },
  {
    id: '4b1902',
    callsign: 'SWR78K',
    typeCode: 'A21N',
    category: 4,
    bearing: 65,
    km: 11,
    altitudeM: 640,
    headingDeg: 245,
    speedMs: 78,
    verticalRateMs: -3.8,
  },
  {
    id: '400a1f',
    callsign: 'BAW388',
    typeCode: 'A319',
    category: 4,
    bearing: 64,
    km: 19,
    altitudeM: 1050,
    headingDeg: 245,
    speedMs: 88,
    verticalRateMs: -4,
  },
  {
    id: 'a12c44',
    callsign: 'UAE183',
    typeCode: 'B77W',
    category: 6,
    bearing: 70,
    km: 27,
    altitudeM: 1500,
    headingDeg: 248,
    speedMs: 102,
    verticalRateMs: -4.5,
  },
  // Cargo heavy departing to the west, lower and slower.
  {
    id: '4d00c9',
    callsign: 'CLX7PL',
    typeCode: 'B744',
    category: 6,
    bearing: 250,
    km: 6,
    altitudeM: 620,
    headingDeg: 247,
    speedMs: 92,
    verticalRateMs: 8,
  },
  // On the ground: taxiing and holding.
  {
    id: '44a7d0',
    callsign: 'BEL9EF',
    typeCode: 'A320',
    category: 4,
    bearing: 120,
    km: 1.2,
    altitudeM: 0,
    headingDeg: 245,
    speedMs: 9,
    verticalRateMs: 0,
    onGround: true,
  },
  {
    id: '4ca812',
    callsign: 'EIN6MX',
    typeCode: 'A320',
    category: 4,
    bearing: 30,
    km: 0.8,
    altitudeM: 0,
    headingDeg: 70,
    speedMs: 6,
    verticalRateMs: 0,
    onGround: true,
  },
  // Others: a helicopter over the ring, a light aircraft, and a high overflight.
  {
    id: '44b3f6',
    callsign: 'OOHEL',
    typeCode: 'EC35',
    category: 8,
    bearing: 200,
    km: 9,
    altitudeM: 450,
    headingDeg: 150,
    speedMs: 55,
    verticalRateMs: 0,
  },
  {
    id: '44c1a8',
    callsign: 'OOSKY',
    typeCode: 'C172',
    category: 2,
    bearing: 330,
    km: 16,
    altitudeM: 750,
    headingDeg: 80,
    speedMs: 50,
    verticalRateMs: 0,
  },
  {
    id: '4b17e9',
    callsign: 'EWG5RT',
    typeCode: 'A320',
    category: 4,
    bearing: 160,
    km: 22,
    altitudeM: 10_400,
    headingDeg: 315,
    speedMs: 230,
    verticalRateMs: 0,
  },
]

/** Trail points every 15 s behind the aircraft, from its heading, speed and climb. */
function trailOf(seed: Seed, at: { lat: number; lon: number }): TrackPoint[] {
  if (seed.onGround) return []
  return [1, 2, 3, 4].map((step) => ({
    ...destinationPoint(at, normalizeDegrees(seed.headingDeg + 180), seed.speedMs * 15 * step),
    altitudeM: Math.max(0, seed.altitudeM - seed.verticalRateMs * 15 * step),
  }))
}

/** A fresh copy of the sample. */
export function sampleTraffic(): Aircraft[] {
  return SEEDS.map((seed) => {
    const at = destinationPoint(EBBR, seed.bearing, seed.km * 1000)
    return {
      id: seed.id,
      callsign: seed.callsign,
      lat: at.lat,
      lon: at.lon,
      altitudeM: seed.altitudeM,
      onGround: seed.onGround ?? false,
      speedMs: seed.speedMs,
      headingDeg: seed.headingDeg,
      verticalRateMs: seed.verticalRateMs,
      category: seed.category,
      typeCode: seed.typeCode,
      trail: trailOf(seed, at),
    }
  })
}
