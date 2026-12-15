/**
 * SERVICE — OpenSky Network `states/all` client for the study window around Brussels.
 * Anonymous access, no API key. Imported only by views.
 * Docs: https://openskynetwork.github.io/opensky-api/rest.html#all-state-vectors
 */
import type { Aircraft } from '@/domain/aircraft'
import { STUDY_BOUNDS } from '@/domain/geo'
import { fetchJson, FetchError, type FetchJsonOptions } from '@/services/http'

export const OPENSKY_URL = 'https://opensky-network.org/api/states/all'
/** Polling interval when the user turns live polling on. */
export const POLL_INTERVAL_MS = 30_000

export function buildStatesUrl(bounds = STUDY_BOUNDS): string {
  const params = new URLSearchParams({
    lamin: String(bounds.lamin),
    lomin: String(bounds.lomin),
    lamax: String(bounds.lamax),
    lomax: String(bounds.lomax),
    // extended=1 adds the ADS-B emitter category (index 17).
    extended: '1',
  })
  return `${OPENSKY_URL}?${params}`
}

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null
const str = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null

/**
 * One state vector (an array, see the OpenSky docs for the indices) to an Aircraft; null when it
 * has no usable identity or position.
 */
export function parseStateVector(row: unknown): Aircraft | null {
  if (!Array.isArray(row)) return null
  const icao24 = str(row[0])
  const lon = num(row[5])
  const lat = num(row[6])
  if (!icao24 || lat === null || lon === null) return null
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null
  const onGround = row[8] === true
  return {
    icao24: icao24.toLowerCase(),
    callsign: str(row[1]),
    originCountry: str(row[2]),
    lat,
    lon,
    altitudeM: onGround ? 0 : (num(row[13]) ?? num(row[7])),
    onGround,
    velocityMs: num(row[9]),
    trackDeg: num(row[10]),
    verticalRateMs: num(row[11]),
    category: num(row[17]),
    // states/all does not carry the aircraft type.
    typeCode: null,
    positionTime: num(row[3]),
  }
}

export interface StatesResult {
  /** Unix seconds of the snapshot; null if missing. */
  time: number | null
  aircraft: Aircraft[]
  /** Rows dropped because they had no position or were malformed. */
  skipped: number
}

/** Parses a `states/all` payload. `states: null` (nothing in the window) is an empty result. */
export function parseStates(payload: unknown): StatesResult {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new FetchError('parse', 'Unexpected OpenSky payload.')
  }
  const { time, states } = payload as { time?: unknown; states?: unknown }
  if (states !== null && states !== undefined && !Array.isArray(states)) {
    throw new FetchError('parse', 'OpenSky "states" is not a list.')
  }
  const rows = Array.isArray(states) ? states : []
  const aircraft = rows.map(parseStateVector).filter((a): a is Aircraft => a !== null)
  return { time: num(time), aircraft, skipped: rows.length - aircraft.length }
}

export async function fetchStates(options: FetchJsonOptions = {}): Promise<StatesResult> {
  return parseStates(await fetchJson(buildStatesUrl(), { timeoutMs: 12_000, ...options }))
}
