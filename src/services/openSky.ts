/**
 * SERVICE — OpenSky Network's `states/all` (https://openskynetwork.github.io/opensky-api/rest.html),
 * anonymous, for the study window around Brussels. Imported only by views.
 * Each state vector is an array; the parser reads it by index, keeps the rows that have a
 * position and an address, and converts to the app's units. Rows that are too short or of the
 * wrong type are dropped, not fatal; a payload that is not a states answer fails as `invalid`.
 */
import type { GeoWindow } from '@/domain/airport'
import type { Aircraft } from '@/domain/aircraft'
import { metresToFeet, mpsToFpm, toKnots } from '@/domain/units'
import { fetchJson } from '@/services/http'

export const OPENSKY_STATES_URL = 'https://opensky-network.org/api/states/all'

/** OpenSky is slow at times; past this the page falls back to the sample. */
const TIMEOUT_MS = 12_000

/** The state vector's fields, by index. */
const F = {
  icao24: 0,
  callsign: 1,
  baroAltitude: 7,
  onGround: 8,
  longitude: 5,
  latitude: 6,
  velocity: 9,
  trueTrack: 10,
  verticalRate: 11,
  geoAltitude: 13,
  category: 17,
} as const

export interface StatesAnswer {
  /** The data's time, Unix seconds. */
  timeS: number
  aircraft: Aircraft[]
}

/** The request for the aircraft inside `window` (with `extended=1` for the emitter category). */
export function statesUrl(window: GeoWindow): string {
  const params = new URLSearchParams({
    lamin: String(window.south),
    lomin: String(window.west),
    lamax: String(window.north),
    lomax: String(window.east),
    extended: '1',
  })
  return `${OPENSKY_STATES_URL}?${params}`
}

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/** One state vector, or null when it cannot be placed on the map. */
function parseState(row: unknown): Aircraft | null {
  if (!Array.isArray(row)) return null
  const icao24 = row[F.icao24]
  const lat = num(row[F.latitude])
  const lon = num(row[F.longitude])
  if (typeof icao24 !== 'string' || !icao24 || lat === null || lon === null) return null
  const callsign = typeof row[F.callsign] === 'string' ? row[F.callsign].trim() : ''
  const altitudeM = num(row[F.baroAltitude]) ?? num(row[F.geoAltitude])
  const velocity = num(row[F.velocity])
  const verticalRate = num(row[F.verticalRate])
  const category = num(row[F.category])
  return {
    icao24: icao24.toLowerCase(),
    callsign: callsign || null,
    typeCode: null,
    category,
    position: [lat, lon],
    altitudeFt: altitudeM === null ? null : Math.round(metresToFeet(altitudeM)),
    onGround: row[F.onGround] === true,
    speedKt: velocity === null ? null : Math.round(toKnots(velocity, 'm/s')),
    trackDeg: num(row[F.trueTrack]),
    verticalRateFpm: verticalRate === null ? null : Math.round(mpsToFpm(verticalRate)),
  }
}

export function parseStates(data: unknown): StatesAnswer {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new Error('expected an object with `time` and `states`')
  const { time, states } = data as Record<string, unknown>
  const timeS = num(time)
  if (timeS === null) throw new Error('`time` is missing')
  // OpenSky answers `states: null` when nothing flies in the window.
  if (states === null || states === undefined) return { timeS, aircraft: [] }
  if (!Array.isArray(states)) throw new Error('`states` is not a list')
  const aircraft = states.map(parseState).filter((a): a is Aircraft => a !== null)
  return { timeS, aircraft }
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchStates(
  window: GeoWindow,
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<StatesAnswer> {
  return fetchJson(statesUrl(window), parseStates, { timeoutMs: TIMEOUT_MS, ...options })
}
