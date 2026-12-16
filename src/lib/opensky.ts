import { STUDY_BOUNDS } from './geo'
import { fetchJson, FetchError, finiteOrNull, isRecord } from './http'

export interface TrackPoint {
  lat: number
  lon: number
  /** metres above mean sea level; 0 on the ground */
  altitude: number
}

/** One aircraft state, the common shape for live and sample data. */
export interface Aircraft {
  icao24: string
  callsign: string
  originCountry: string
  lat: number
  lon: number
  /** metres; barometric if available, else geometric; 0 when on the ground */
  altitude: number
  onGround: boolean
  /** m/s */
  velocity: number | null
  /** degrees clockwise from north */
  track: number | null
  /** m/s */
  verticalRate: number | null
  /** ADS-B emitter category (OpenSky `extended=1`), null when not reported */
  category: number | null
  /** ICAO type designator; not provided by OpenSky states, only by the bundled sample */
  typeCode: string | null
  /** seconds since epoch */
  lastContact: number | null
  /** Earlier positions, oldest first (from previous polls or bundled sample) */
  history: TrackPoint[]
}

export interface StatesResult {
  time: number | null
  aircraft: Aircraft[]
  /** rows that were present but unusable (no position, wrong shape) */
  skipped: number
}

export const OPENSKY_BASE = 'https://opensky-network.org/api/states/all'

export function buildStatesUrl(bounds: { lamin: number, lomin: number, lamax: number, lomax: number } = STUDY_BOUNDS): string {
  const params = new URLSearchParams({
    lamin: String(bounds.lamin),
    lomin: String(bounds.lomin),
    lamax: String(bounds.lamax),
    lomax: String(bounds.lomax),
    extended: '1'
  })
  return `${OPENSKY_BASE}?${params.toString()}`
}

/** Parse one `states` row (positional array per the OpenSky REST docs). */
export function parseStateVector(row: unknown, typeCodes: Record<string, string> = {}): Aircraft | null {
  if (!Array.isArray(row) || row.length < 17) return null
  const icao24 = typeof row[0] === 'string' ? row[0].trim().toLowerCase() : ''
  const lon = finiteOrNull(row[5])
  const lat = finiteOrNull(row[6])
  if (!icao24 || lat === null || lon === null) return null
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null

  const onGround = row[8] === true
  const baro = finiteOrNull(row[7])
  const geo = finiteOrNull(row[13])
  const altitude = onGround ? 0 : Math.max(0, baro ?? geo ?? 0)
  const category = finiteOrNull(row[17])

  return {
    icao24,
    callsign: typeof row[1] === 'string' ? row[1].trim() : '',
    originCountry: typeof row[2] === 'string' ? row[2] : '',
    lat,
    lon,
    altitude,
    onGround,
    velocity: finiteOrNull(row[9]),
    track: finiteOrNull(row[10]),
    verticalRate: finiteOrNull(row[11]),
    category: category === null ? null : Math.trunc(category),
    typeCode: typeCodes[icao24] ?? null,
    lastContact: finiteOrNull(row[4]),
    history: []
  }
}

/**
 * Parse a `states/all` payload. `states: null` (no traffic) is a valid empty result;
 * anything that is not an object with a `states` array or null is malformed.
 */
export function parseStates(payload: unknown, typeCodes: Record<string, string> = {}): StatesResult {
  if (!isRecord(payload)) throw new FetchError('parse', 'OpenSky payload is not an object')
  const states = payload.states
  if (states !== null && states !== undefined && !Array.isArray(states)) {
    throw new FetchError('parse', 'OpenSky payload has no states list')
  }
  const rows = Array.isArray(states) ? states : []
  const aircraft: Aircraft[] = []
  let skipped = 0
  for (const row of rows) {
    const parsed = parseStateVector(row, typeCodes)
    if (parsed) aircraft.push(parsed)
    else skipped++
  }
  return { time: finiteOrNull(payload.time), aircraft, skipped }
}

export async function fetchStates(options: { fetchImpl?: typeof fetch, timeoutMs?: number } = {}): Promise<StatesResult> {
  const json = await fetchJson(buildStatesUrl(), { timeoutMs: options.timeoutMs ?? 12_000, fetchImpl: options.fetchImpl })
  return parseStates(json)
}

/**
 * Carry previous positions forward so live aircraft get a short real track over several
 * polls. Only the most recent `maxPoints` earlier positions are kept.
 */
export function mergeHistory(previous: Aircraft[], next: Aircraft[], maxPoints = 6): Aircraft[] {
  const byId = new Map(previous.map(a => [a.icao24, a]))
  return next.map((aircraft) => {
    const before = byId.get(aircraft.icao24)
    if (!before) return aircraft
    const moved = before.lat !== aircraft.lat || before.lon !== aircraft.lon
    const history = moved
      ? [...before.history, { lat: before.lat, lon: before.lon, altitude: before.altitude }]
      : before.history
    return { ...aircraft, history: history.slice(-maxPoints) }
  })
}
