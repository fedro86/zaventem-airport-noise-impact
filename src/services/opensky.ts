/**
 * SERVICE — OpenSky Network `states/all` for the study window around Brussels
 * (https://openskynetwork.github.io/opensky-api/rest.html#all-state-vectors). Anonymous, no key:
 * the query is a bounding box, with `extended=1` for the ADS-B emitter category. Imported only
 * by views. A state vector is an array by position; a row without a usable position is dropped,
 * a payload that isn't one at all fails as `invalid`.
 */
import type { Aircraft } from '@/domain/aircraft'
import { STUDY_BOUNDS, type StudyBounds } from '@/domain/airport'
import { fetchJson, type FetchJsonOptions } from '@/services/http'

export const OPENSKY_URL = 'https://opensky-network.org/api/states/all'

export interface TrafficSnapshot {
  /** OpenSky's time of the states, Unix seconds. */
  timeS: number
  aircraft: Aircraft[]
}

/** The query URL for a bounding box. */
export function statesUrl(bounds: StudyBounds = STUDY_BOUNDS): string {
  const params = new URLSearchParams({
    lamin: String(bounds.south),
    lomin: String(bounds.west),
    lamax: String(bounds.north),
    lomax: String(bounds.east),
    extended: '1',
  })
  return `${OPENSKY_URL}?${params}`
}

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/** One state vector, or null when it has no aircraft address or no valid position. */
export function parseState(row: unknown): Aircraft | null {
  if (!Array.isArray(row)) return null
  const icao24 = typeof row[0] === 'string' ? row[0].trim().toLowerCase() : ''
  const lon = num(row[5])
  const lat = num(row[6])
  if (!icao24 || lat === null || lon === null) return null
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  const callsign = typeof row[1] === 'string' && row[1].trim() ? row[1].trim() : null
  const category = num(row[17])
  return {
    icao24,
    callsign,
    lat,
    lon,
    altitudeM: num(row[7]) ?? num(row[13]),
    onGround: row[8] === true,
    velocityMps: num(row[9]),
    headingDeg: num(row[10]),
    verticalRateMps: num(row[11]),
    category: category !== null && Number.isInteger(category) ? category : null,
    typeCode: null,
  }
}

/** The whole answer. `states: null` (nobody in the box) is an empty list, not an error. */
export function parseStates(data: unknown): TrafficSnapshot {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new Error('expected an object with `time` and `states`')
  const { time, states } = data as Record<string, unknown>
  if (states !== null && states !== undefined && !Array.isArray(states))
    throw new Error('`states` is not a list')
  const aircraft = (states ?? []).map(parseState).filter((a): a is Aircraft => a !== null)
  return { timeS: num(time) ?? 0, aircraft }
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchTraffic(options: Pick<FetchJsonOptions, 'signal' | 'timeoutMs'> = {}) {
  return fetchJson(statesUrl(), parseStates, options)
}
