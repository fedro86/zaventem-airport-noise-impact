/**
 * SERVICE — OpenSky Network `states/all` client (https://openskynetwork.github.io/opensky-api/rest.html),
 * anonymous, for the study window around Brussels. The parser turns each state vector into the
 * app's Aircraft; a row without a position is dropped, a row with missing extras keeps them null.
 * `states: null` (nothing in the window) is an empty list, not an error.
 * Imported only by views. Tested in openSky.test.ts on a stubbed fetch.
 */
import { STUDY_WINDOW } from '@/domain/airport'
import type { Aircraft } from '@/domain/traffic'
import { fetchJson } from '@/services/http'

const BASE_URL = 'https://opensky-network.org/api/states/all'

export function buildStatesUrl(window = STUDY_WINDOW): string {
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

/** One state vector (an array, by index) to an Aircraft, or null without a usable position. */
function parseState(row: unknown): Aircraft | null {
  if (!Array.isArray(row)) return null
  const id = typeof row[0] === 'string' ? row[0].trim() : ''
  const lon = num(row[5])
  const lat = num(row[6])
  if (!id || lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  const onGround = row[8] === true
  const altitude = num(row[13]) ?? num(row[7])
  if (altitude === null && !onGround) return null
  const callsign = typeof row[1] === 'string' && row[1].trim() ? row[1].trim() : null
  return {
    id,
    callsign,
    lat,
    lon,
    altitudeM: onGround ? 0 : Math.max(0, altitude ?? 0),
    onGround,
    speedMps: num(row[9]),
    headingDeg: num(row[10]),
    category: num(row[17]),
    typeCode: null,
  }
}

export function parseStates(data: unknown): Aircraft[] {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new Error('expected an object')
  const { states } = data as Record<string, unknown>
  if (states === null || states === undefined) return []
  if (!Array.isArray(states)) throw new Error('`states` is not a list')
  return states.flatMap((row) => parseState(row) ?? [])
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchAircraft(
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<Aircraft[]> {
  return fetchJson(buildStatesUrl(), parseStates, options)
}
