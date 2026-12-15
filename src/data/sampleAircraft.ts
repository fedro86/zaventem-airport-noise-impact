import type { Aircraft, TrackPoint } from '../lib/aircraft'
import { destination } from '../lib/geo'

/**
 * A bundled, synthetic snapshot of traffic around EBBR, used when OpenSky
 * cannot be reached or when `?sample=1` is in the URL. Positions follow typical
 * runway 25 departures/arrivals plus a few overflights; they are illustrative,
 * not a recording of real flights.
 */

const FT = 0.3048
const KT = 1852 / 3600

/** Approximate runway ends used to anchor the synthetic tracks. */
const RWY25R_LIFTOFF = { lat: 50.8935, lon: 4.4655 }
const RWY25L_THRESHOLD = { lat: 50.8925, lon: 4.5050 }
const RWY01_THRESHOLD = { lat: 50.8800, lon: 4.4790 }
const RWY07L_LIFTOFF = { lat: 50.9050, lon: 4.5070 }

interface Leg {
  bearing: number
  km: number
  /** Altitude in feet at the end of the leg. */
  toFt: number
}

/** Expand legs into points every `stepKm`, linearly interpolating altitude. */
function flyLegs(start: { lat: number, lon: number }, startFt: number, legs: Leg[], stepKm = 1.5): TrackPoint[] {
  const points: TrackPoint[] = [{ lat: start.lat, lon: start.lon, altitudeM: startFt * FT }]
  let pos = start
  let ft = startFt
  for (const leg of legs) {
    const steps = Math.max(1, Math.round(leg.km / stepKm))
    for (let i = 1; i <= steps; i++) {
      const next = destination(pos.lat, pos.lon, leg.bearing, (leg.km * 1000) / steps)
      const alt = ft + ((leg.toFt - ft) * i) / steps
      points.push({ lat: next.lat, lon: next.lon, altitudeM: alt * FT })
      pos = next
    }
    ft = leg.toFt
  }
  return points
}

/** Reverse a path flown outward so it reads as an arrival, oldest point first. */
function arrival(points: TrackPoint[]): TrackPoint[] {
  return points.slice().reverse()
}

interface SampleSpec {
  icao24: string
  callsign: string
  country: string
  typeCode: string | null
  category: number
  speedKt: number
  verticalFpm: number
  path: TrackPoint[]
  /** How many of the last path points to keep as the visible track stretch. */
  keep?: number
  onGround?: boolean
}

function toAircraft(spec: SampleSpec): Aircraft {
  const track = spec.path.slice(-(spec.keep ?? 6))
  const last = track[track.length - 1]!
  const prev = track[track.length - 2] ?? last
  const dy = last.lat - prev.lat
  const dx = (last.lon - prev.lon) * Math.cos((last.lat * Math.PI) / 180)
  const heading = (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360
  return {
    icao24: spec.icao24,
    callsign: spec.callsign,
    originCountry: spec.country,
    lat: last.lat,
    lon: last.lon,
    altitudeM: spec.onGround ? 0 : last.altitudeM,
    onGround: spec.onGround ?? false,
    velocityMs: spec.speedKt * KT,
    trackDeg: Math.round(heading),
    verticalRateMs: (spec.verticalFpm * FT) / 60,
    category: spec.category,
    typeCode: spec.typeCode,
    track
  }
}

const specs: SampleSpec[] = [
  // Runway 25R departures: straight out toward Brussels, then the usual turns.
  {
    icao24: '44a1b2', callsign: 'BEL7HC', country: 'Belgium', typeCode: 'A320', category: 4, speedKt: 165, verticalFpm: 2400,
    path: flyLegs(RWY25R_LIFTOFF, 0, [{ bearing: 245, km: 7, toFt: 2600 }]), keep: 6
  },
  {
    icao24: '44a3c4', callsign: 'TUI3LK', country: 'Belgium', typeCode: 'B38M', category: 4, speedKt: 210, verticalFpm: 2100,
    path: flyLegs(RWY25R_LIFTOFF, 0, [{ bearing: 245, km: 8, toFt: 3000 }, { bearing: 210, km: 9, toFt: 6000 }]), keep: 6
  },
  {
    icao24: '06a1f1', callsign: 'QTR8CF', country: 'Qatar', typeCode: 'B77L', category: 6, speedKt: 180, verticalFpm: 1500,
    path: flyLegs(RWY25R_LIFTOFF, 0, [{ bearing: 245, km: 5, toFt: 1700 }]), keep: 4
  },
  {
    icao24: '4ca7e2', callsign: 'RYR4TB', country: 'Ireland', typeCode: 'B738', category: 4, speedKt: 230, verticalFpm: 1900,
    path: flyLegs(RWY25R_LIFTOFF, 0, [{ bearing: 245, km: 8, toFt: 3000 }, { bearing: 290, km: 12, toFt: 7000 }]), keep: 6
  },
  // Runway 25L arrivals from the east (over the Flemish belt).
  {
    icao24: '44a8d0', callsign: 'BEL3PY', country: 'Belgium', typeCode: 'A319', category: 4, speedKt: 145, verticalFpm: -750,
    path: arrival(flyLegs(RWY25L_THRESHOLD, 50, [{ bearing: 65, km: 9, toFt: 2700 }])), keep: 4
  },
  {
    icao24: '3c6dd4', callsign: 'DLH4AR', country: 'Germany', typeCode: 'A21N', category: 4, speedKt: 160, verticalFpm: -800,
    path: arrival(flyLegs(RWY25L_THRESHOLD, 50, [{ bearing: 65, km: 18, toFt: 4000 }])).slice(0, 6), keep: 6
  },
  {
    icao24: '4b1814', callsign: 'SWR77B', country: 'Switzerland', typeCode: 'BCS3', category: 4, speedKt: 190, verticalFpm: -600,
    path: arrival(flyLegs(RWY25L_THRESHOLD, 50, [{ bearing: 65, km: 26, toFt: 6000 }])).slice(0, 6), keep: 6
  },
  {
    icao24: '44c0aa', callsign: 'BCS5BT', country: 'Belgium', typeCode: 'B752', category: 5, speedKt: 150, verticalFpm: -700,
    path: arrival(flyLegs(RWY25L_THRESHOLD, 50, [{ bearing: 65, km: 5, toFt: 1600 }])), keep: 4
  },
  // A runway 01 arrival from the south and a 07L departure.
  {
    icao24: '4d2229', callsign: 'LGL8WN', country: 'Luxembourg', typeCode: 'DH8D', category: 3, speedKt: 140, verticalFpm: -650,
    path: arrival(flyLegs(RWY01_THRESHOLD, 50, [{ bearing: 195, km: 10, toFt: 3000 }])).slice(0, 6), keep: 6
  },
  {
    icao24: '485f3e', callsign: 'KLM56K', country: 'Netherlands', typeCode: 'E295', category: 4, speedKt: 200, verticalFpm: 2000,
    path: flyLegs(RWY07L_LIFTOFF, 0, [{ bearing: 65, km: 7, toFt: 3000 }, { bearing: 20, km: 6, toFt: 5000 }]), keep: 5
  },
  // Taxiing / holding on the ground.
  {
    icao24: '44a0e5', callsign: 'BEL2CA', country: 'Belgium', typeCode: 'A333', category: 6, speedKt: 12, verticalFpm: 0,
    path: [{ lat: 50.9020, lon: 4.4925, altitudeM: 0 }], keep: 1, onGround: true
  },
  // Higher traffic passing over the study window.
  {
    icao24: '400f12', callsign: 'BAW2KF', country: 'United Kingdom', typeCode: 'A20N', category: 4, speedKt: 290, verticalFpm: -1200,
    path: flyLegs({ lat: 50.7400, lon: 4.1200 }, 9000, [{ bearing: 50, km: 10, toFt: 7500 }]), keep: 5
  },
  {
    icao24: '3949e1', callsign: 'AFR16TQ', country: 'France', typeCode: 'A321', category: 4, speedKt: 260, verticalFpm: 1800,
    path: flyLegs({ lat: 50.8300, lon: 4.3000 }, 5000, [{ bearing: 200, km: 12, toFt: 9000 }]), keep: 5
  },
  {
    icao24: '45ac21', callsign: 'OYKFA', country: 'Denmark', typeCode: null, category: 2, speedKt: 105, verticalFpm: 0,
    path: flyLegs({ lat: 51.0300, lon: 4.6500 }, 2000, [{ bearing: 120, km: 6, toFt: 2000 }]), keep: 4
  }
]

export const SAMPLE_AIRCRAFT: readonly Aircraft[] = specs.map(toAircraft)

/** Nominal snapshot time of the sample (unix seconds); only used for display. */
export const SAMPLE_TIME = Date.UTC(2026, 0, 15, 9, 30) / 1000
