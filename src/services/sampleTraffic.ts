/**
 * SERVICE — the bundled sample of aircraft, shown when OpenSky cannot be reached or with
 * `?sample=1`. Invented but plausible traffic in a runway 25 configuration: departures from 25R,
 * arrivals on 25L, one taxiing aircraft, low general aviation and a high overflight.
 * Each aircraft carries a short recorded track, as live positions do after back-projection.
 */
import type { Aircraft, TrackFix } from '@/domain/aircraft'
import { destination, type LatLon } from '@/domain/geo'
import { TRACK_STEP_S, TRACK_STEPS } from '@/domain/noise'

interface Leg {
  bearingDeg: number
  distanceM: number
}

/** Position and current bearing after `s` metres along `legs` from `start`. */
function along(start: LatLon, legs: Leg[], s: number): { point: LatLon; bearingDeg: number } {
  let point = start
  let left = Math.max(0, s)
  for (const leg of legs) {
    if (left <= leg.distanceM)
      return { point: destination(point, leg.bearingDeg, left), bearingDeg: leg.bearingDeg }
    point = destination(point, leg.bearingDeg, leg.distanceM)
    left -= leg.distanceM
  }
  const last = legs[legs.length - 1]!
  return { point: destination(point, last.bearingDeg, left), bearingDeg: last.bearingDeg }
}

interface Flight {
  icao24: string
  callsign: string
  originCountry: string
  typeCode: string | null
  category: number
  start: LatLon
  legs: Leg[]
  /** Distance flown along the legs, metres. */
  s: number
  speedMs: number
  /** Altitude (m) at a distance along the legs. */
  altitude: (s: number) => number
}

function fly(f: Flight, now: number): Aircraft {
  const here = along(f.start, f.legs, f.s)
  const track: TrackFix[] = []
  for (let step = TRACK_STEPS; step >= 1; step--) {
    const s = f.s - step * TRACK_STEP_S * f.speedMs
    if (s < 0) continue
    track.push({ ...along(f.start, f.legs, s).point, altitudeM: f.altitude(s) })
  }
  const altitudeM = f.altitude(f.s)
  const before = f.altitude(Math.max(0, f.s - f.speedMs * 10))
  return {
    icao24: f.icao24,
    callsign: f.callsign,
    originCountry: f.originCountry,
    lat: here.point.lat,
    lon: here.point.lon,
    altitudeM,
    onGround: false,
    velocityMs: f.speedMs,
    trackDeg: here.bearingDeg,
    verticalRateMs: Math.round(((altitudeM - before) / 10) * 10) / 10,
    category: f.category,
    typeCode: f.typeCode,
    positionTime: now,
    track,
  }
}

/** Runway ends (approximate). */
const END_25R: LatLon = { lat: 50.8984, lon: 4.4757 }
const THRESHOLD_25L: LatLon = { lat: 50.8956, lon: 4.5114 }

const climb = (s: number) => Math.round(60 + s * 0.085)
const descent = (distanceToThresholdM: number) => Math.round(60 + distanceToThresholdM * 0.052)

/** Arrival on 25L: flies west toward the threshold; `s` counts down to it. */
function arrival(
  icao24: string,
  callsign: string,
  originCountry: string,
  typeCode: string,
  category: number,
  distanceOutM: number,
): Flight {
  const start = destination(THRESHOLD_25L, 65, 30_000)
  return {
    icao24,
    callsign,
    originCountry,
    typeCode,
    category,
    start,
    legs: [{ bearingDeg: 245, distanceM: 30_000 }],
    s: 30_000 - distanceOutM,
    speedMs: 75,
    altitude: (s) => descent(30_000 - s),
  }
}

/** Departure from 25R; `legs` after the runway end. */
function departure(
  icao24: string,
  callsign: string,
  originCountry: string,
  typeCode: string,
  category: number,
  legs: Leg[],
  s: number,
): Flight {
  return {
    icao24,
    callsign,
    originCountry,
    typeCode,
    category,
    start: END_25R,
    legs,
    s,
    speedMs: 85,
    altitude: climb,
  }
}

const FLIGHTS: Flight[] = [
  departure(
    '44a8c1',
    'BEL3TR',
    'Belgium',
    'A320',
    4,
    [{ bearingDeg: 245, distanceM: 40_000 }],
    4_500,
  ),
  departure(
    '4d0105',
    'DHK4WK',
    'Luxembourg',
    'A306',
    6,
    [
      { bearingDeg: 245, distanceM: 3_000 },
      { bearingDeg: 275, distanceM: 40_000 },
    ],
    11_000,
  ),
  departure(
    '4b1a2e',
    'BEL7AN',
    'Belgium',
    'E190',
    4,
    [
      { bearingDeg: 245, distanceM: 4_000 },
      { bearingDeg: 205, distanceM: 40_000 },
    ],
    16_000,
  ),
  departure(
    '3c66b4',
    'GTI8023',
    'United States',
    'B744',
    6,
    [{ bearingDeg: 245, distanceM: 40_000 }],
    7_500,
  ),
  arrival('44cdc5', 'BEL94D', 'Belgium', 'A20N', 4, 6_000),
  arrival('4ca7b5', 'ETH726', 'Ethiopia', 'B77W', 6, 15_000),
  arrival('406a93', 'EZY61QA', 'United Kingdom', 'A319', 4, 24_000),
  {
    icao24: '44f0a1',
    callsign: 'OOHDN',
    originCountry: 'Belgium',
    typeCode: null,
    category: 8,
    start: { lat: 50.86, lon: 4.33 },
    legs: [{ bearingDeg: 80, distanceM: 30_000 }],
    s: 3_000,
    speedMs: 55,
    altitude: () => 330,
  },
  {
    icao24: '44b2f7',
    callsign: 'OOVMB',
    originCountry: 'Belgium',
    typeCode: 'C172',
    category: 2,
    start: { lat: 51.03, lon: 4.6 },
    legs: [{ bearingDeg: 200, distanceM: 30_000 }],
    s: 6_000,
    speedMs: 50,
    altitude: () => 610,
  },
  {
    icao24: '3c4a8f',
    callsign: 'DLH9KT',
    originCountry: 'Germany',
    typeCode: 'B738',
    category: 4,
    start: { lat: 50.75, lon: 4.1 },
    legs: [{ bearingDeg: 60, distanceM: 80_000 }],
    s: 35_000,
    speedMs: 230,
    altitude: () => 10_970,
  },
]

/** The sample, timestamped `now` (Unix seconds). */
export function sampleAircraft(now = Math.floor(Date.now() / 1000)): Aircraft[] {
  const flying = FLIGHTS.map((f) => fly(f, now))
  const taxiing: Aircraft = {
    icao24: '44ce77',
    callsign: 'BEL56L',
    originCountry: 'Belgium',
    lat: 50.9039,
    lon: 4.479,
    altitudeM: 0,
    onGround: true,
    velocityMs: 7.7,
    trackDeg: 65,
    verticalRateMs: null,
    category: 4,
    typeCode: 'A319',
    positionTime: now,
  }
  return [...flying, taxiing]
}
