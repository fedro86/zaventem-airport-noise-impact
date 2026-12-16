/**
 * SERVICE — OpenSky Network `states/all` client for a study window around Brussels Airport.
 * Docs: https://openskynetwork.github.io/opensky-api/rest.html#all-state-vectors
 *
 * Anonymous access, no key. OpenSky limits anonymous calls and may refuse browsers outright
 * (CORS, 429): the view then falls back to the bundled sample and says so.
 * Talks HTTP through fetchJson; the parser turns each state vector into the app's Aircraft and
 * skips rows that lack an address or a position. Tested in opensky.test.ts.
 */
import type { Aircraft } from '@/domain/aircraft'
import { fetchJson } from '@/services/http'

const BASE_URL = 'https://opensky-network.org/api/states/all'

export interface StudyWindow {
  south: number
  west: number
  north: number
  east: number
}

/** About 30 km around EBBR: the airport, Brussels and the Flemish belt. */
export const STUDY_WINDOW: StudyWindow = { south: 50.62, west: 4.0, north: 51.18, east: 4.98 }

export interface StatesSnapshot {
  /** OpenSky's time of the snapshot, Unix seconds. */
  time: number
  aircraft: Aircraft[]
}

/** The `states/all` URL for a bounding box, with the emitter category (`extended=1`). */
export function buildStatesUrl(window: StudyWindow = STUDY_WINDOW): string {
  const params = new URLSearchParams({
    lamin: String(window.south),
    lomin: String(window.west),
    lamax: String(window.north),
    lomax: String(window.east),
    extended: '1',
  })
  return `${BASE_URL}?${params}`
}

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/**
 * One state vector: [icao24, callsign, origin_country, time_position, last_contact, longitude,
 * latitude, baro_altitude, on_ground, velocity, true_track, vertical_rate, sensors,
 * geo_altitude, squawk, spi, position_source, category]. Null when unusable.
 */
function parseState(row: unknown): Aircraft | null {
  if (!Array.isArray(row)) return null
  const id = row[0]
  const lon = num(row[5])
  const lat = num(row[6])
  if (typeof id !== 'string' || !id.trim() || lat === null || lon === null) return null
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  const callsign = typeof row[1] === 'string' && row[1].trim() ? row[1].trim() : null
  return {
    id: id.trim().toLowerCase(),
    callsign,
    lat,
    lon,
    altitudeM: num(row[7]) ?? num(row[13]),
    onGround: row[8] === true,
    speedMs: num(row[9]),
    headingDeg: num(row[10]),
    verticalRateMs: num(row[11]),
    category: num(row[17]),
    typeCode: null,
    trail: [],
  }
}

/** Checks the payload; `states: null` (nobody in the window) is an empty list. */
export function parseStates(data: unknown): StatesSnapshot {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new Error('expected an object with `time` and `states`')
  const { time, states } = data as Record<string, unknown>
  if (typeof time !== 'number') throw new Error('`time` is missing')
  if (states !== null && states !== undefined && !Array.isArray(states))
    throw new Error('`states` is not a list')
  const aircraft = (states ?? []).flatMap((row) => parseState(row) ?? [])
  return { time, aircraft }
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchStates(
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<StatesSnapshot> {
  return fetchJson(buildStatesUrl(), parseStates, { timeoutMs: 12_000, ...options })
}
