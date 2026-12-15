import type { Aircraft } from './aircraft'
import { STUDY_BBOX, type BBox } from './geo'
import { FetchError, fetchJson, finiteOrNull, isRecord, type FetchJsonOptions } from './http'

export const OPENSKY_STATES_URL = 'https://opensky-network.org/api/states/all'

/** Build the anonymous `states/all` query for a bounding box (with emitter categories). */
export function buildStatesUrl(bbox: BBox = STUDY_BBOX): string {
  const params = new URLSearchParams({
    lamin: bbox.lamin.toFixed(4),
    lomin: bbox.lomin.toFixed(4),
    lamax: bbox.lamax.toFixed(4),
    lomax: bbox.lomax.toFixed(4),
    extended: '1'
  })
  return `${OPENSKY_STATES_URL}?${params.toString()}`
}

export interface StatesResult {
  /** OpenSky snapshot time (unix seconds) or null if missing. */
  time: number | null
  aircraft: Aircraft[]
  /** State vectors that were present but could not be used (no position, bad shape). */
  skipped: number
}

/**
 * Parse a `states/all` payload. Indices follow the OpenSky REST documentation:
 * 0 icao24, 1 callsign, 2 origin_country, 5 longitude, 6 latitude, 7 baro_altitude,
 * 8 on_ground, 9 velocity, 10 true_track, 11 vertical_rate, 13 geo_altitude, 17 category.
 * `states: null` is valid and means no aircraft in the window.
 */
export function parseStates(payload: unknown): StatesResult {
  if (!isRecord(payload)) {
    throw new FetchError('parse', 'OpenSky payload is not an object')
  }
  const time = finiteOrNull(payload.time)
  const states = payload.states
  if (states === null || states === undefined) {
    return { time, aircraft: [], skipped: 0 }
  }
  if (!Array.isArray(states)) {
    throw new FetchError('parse', 'OpenSky "states" is not a list')
  }

  const aircraft: Aircraft[] = []
  let skipped = 0
  for (const row of states) {
    const parsed = parseStateVector(row)
    if (parsed) aircraft.push(parsed)
    else skipped++
  }
  return { time, aircraft, skipped }
}

export function parseStateVector(row: unknown): Aircraft | null {
  if (!Array.isArray(row)) return null
  const icao24 = typeof row[0] === 'string' ? row[0].trim().toLowerCase() : ''
  const lon = finiteOrNull(row[5])
  const lat = finiteOrNull(row[6])
  if (!icao24 || lat === null || lon === null) return null
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null

  const onGround = row[8] === true
  const baro = finiteOrNull(row[7])
  const geo = finiteOrNull(row[13])
  const altitude = onGround ? 0 : Math.max(0, baro ?? geo ?? 0)
  const callsign = typeof row[1] === 'string' && row[1].trim() ? row[1].trim() : null
  const category = finiteOrNull(row[17])

  return {
    icao24,
    callsign,
    originCountry: typeof row[2] === 'string' && row[2] ? row[2] : null,
    lat,
    lon,
    altitudeM: altitude,
    onGround,
    velocityMs: finiteOrNull(row[9]),
    trackDeg: finiteOrNull(row[10]),
    verticalRateMs: finiteOrNull(row[11]),
    category: category !== null && Number.isInteger(category) ? category : null,
    typeCode: null
  }
}

export async function fetchStates(bbox: BBox = STUDY_BBOX, options: FetchJsonOptions = {}): Promise<StatesResult> {
  const payload = await fetchJson(buildStatesUrl(bbox), { timeoutMs: 12_000, ...options })
  return parseStates(payload)
}
