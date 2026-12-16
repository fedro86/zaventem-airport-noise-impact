/**
 * SERVICE — client for the OpenSky Network REST API, `states/all` over the study window around
 * Brussels (https://openskynetwork.github.io/opensky-api/rest.html). Anonymous: no key.
 * Imported only by views. Each state vector becomes an `Aircraft`; rows without a position are
 * dropped (partial payloads are normal), a payload of the wrong shape fails as `invalid`.
 */
import type { Aircraft } from '@/domain/aircraft'
import { STUDY_WINDOW, type GeoWindow } from '@/domain/airport'
import { fetchJson } from '@/services/http'

export const OPENSKY_STATES_URL = 'https://opensky-network.org/api/states/all'

/** The states/all URL for a window, with `extended=1` so each row carries its emitter category. */
export function buildStatesUrl(window: GeoWindow = STUDY_WINDOW): string {
  const url = new URL(OPENSKY_STATES_URL)
  url.searchParams.set('lamin', String(window.south))
  url.searchParams.set('lomin', String(window.west))
  url.searchParams.set('lamax', String(window.north))
  url.searchParams.set('lomax', String(window.east))
  url.searchParams.set('extended', '1')
  return url.toString()
}

/** One answer: when OpenSky took the snapshot (Unix seconds) and the aircraft in it. */
export interface TrafficSnapshot {
  time: number | null
  aircraft: Aircraft[]
}

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/** One state vector (an array, by index per the docs); null when it has no usable position. */
export function parseState(row: unknown): Aircraft | null {
  if (!Array.isArray(row)) return null
  const icao24 = row[0]
  const lon = num(row[5])
  const lat = num(row[6])
  if (typeof icao24 !== 'string' || !icao24 || lat === null || lon === null) return null
  const callsign = typeof row[1] === 'string' && row[1].trim() ? row[1].trim() : null
  const category = num(row[17])
  return {
    icao24,
    callsign,
    lat,
    lon,
    altitudeM: num(row[7]) ?? num(row[13]),
    onGround: row[8] === true,
    velocityMs: num(row[9]),
    trackDeg: num(row[10]),
    verticalRateMs: num(row[11]),
    category: category !== null && Number.isInteger(category) ? category : null,
    typeCode: null,
  }
}

/** The states/all payload; `states: null` (nothing in the window) is an empty snapshot. */
export function parseStates(data: unknown): TrafficSnapshot {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new Error('expected an object with `states`')
  const { time, states } = data as Record<string, unknown>
  if (states !== null && states !== undefined && !Array.isArray(states))
    throw new Error('`states` is neither a list nor null')
  const aircraft = (states ?? []).map(parseState).filter((a): a is Aircraft => a !== null)
  return { time: num(time), aircraft }
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchTraffic(
  options: { signal?: AbortSignal; window?: GeoWindow } = {},
): Promise<TrafficSnapshot> {
  return fetchJson(buildStatesUrl(options.window), parseStates, {
    signal: options.signal,
    timeoutMs: 12_000,
  })
}
