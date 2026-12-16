/**
 * SERVICE — client for OpenSky Network's `states/all` (https://openskynetwork.github.io/opensky-api/rest.html),
 * anonymous, for the study window around Brussels. Imported only by views.
 * Talks HTTP through fetchJson and parses each answer into the app's own types. Tested in
 * opensky.test.ts on a stubbed fetch.
 */
import { STUDY_WINDOW, type Bounds } from '@/domain/airport'
import { fetchJson } from '@/services/http'
import { SAMPLE_STATES, SAMPLE_TYPE_CODES } from '@/services/openskySample'

export const OPENSKY_STATES_URL = 'https://opensky-network.org/api/states/all'

/** One aircraft as the app knows it. Units: metres, metres per second, degrees. */
export interface Aircraft {
  icao24: string
  callsign: string
  country: string
  lat: number
  lon: number
  /** Geometric altitude, else barometric; null when unknown. */
  altitudeM: number | null
  onGround: boolean
  speedMps: number | null
  /** True track, degrees clockwise from north. */
  headingDeg: number | null
  verticalRateMps: number | null
  /** ADS-B emitter category (0 to 20), when OpenSky sends it. */
  category: number | null
  /** ICAO type code, when known (the sample's database; never from OpenSky itself). */
  typeCode: string | null
}

export interface Traffic {
  /** Unix seconds of the snapshot. */
  time: number | null
  aircraft: Aircraft[]
}

/** The `states/all` URL for a box, asking for the emitter category (`extended=1`). */
export function statesUrl(window: Bounds = STUDY_WINDOW): string {
  const url = new URL(OPENSKY_STATES_URL)
  url.searchParams.set('lamin', String(window.south))
  url.searchParams.set('lomin', String(window.west))
  url.searchParams.set('lamax', String(window.north))
  url.searchParams.set('lomax', String(window.east))
  url.searchParams.set('extended', '1')
  return url.toString()
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** One state vector, or null when it cannot be placed on the map (no id or no position). */
function parseRow(row: unknown, typeCodes: Record<string, string>): Aircraft | null {
  if (!Array.isArray(row)) return null
  const [icao24, callsign, country, , , lon, lat, baro, onGround, velocity, track, vr] = row
  const geo = row[13]
  const category = row[17]
  const latitude = num(lat)
  const longitude = num(lon)
  if (typeof icao24 !== 'string' || !icao24 || latitude === null || longitude === null) return null
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null
  return {
    icao24,
    callsign: typeof callsign === 'string' ? callsign.trim() : '',
    country: typeof country === 'string' ? country : '',
    lat: latitude,
    lon: longitude,
    altitudeM: num(geo) ?? num(baro),
    onGround: onGround === true,
    speedMps: num(velocity),
    headingDeg: num(track),
    verticalRateMps: num(vr),
    category: num(category),
    typeCode: typeCodes[icao24] ?? null,
  }
}

/**
 * Parses a `states/all` answer. `states: null` (nobody in the box) is an empty list; rows that
 * cannot be placed are skipped, short rows keep what they have. Throws on anything that is not
 * that answer.
 */
export function parseStates(data: unknown, typeCodes: Record<string, string> = {}): Traffic {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new Error('expected an object with `states`')
  const { time, states } = data as Record<string, unknown>
  if (states !== null && states !== undefined && !Array.isArray(states))
    throw new Error('`states` is not a list')
  const aircraft = (states ?? []).flatMap((row) => parseRow(row, typeCodes) ?? [])
  return { time: num(time), aircraft }
}

/** Live positions in the study window. Pass the view's `signal`. */
export function fetchTraffic(options: { signal?: AbortSignal } = {}): Promise<Traffic> {
  return fetchJson(statesUrl(), (data) => parseStates(data), options)
}

/** The bundled sample, through the same parser as live positions. */
export function sampleTraffic(): Traffic {
  return parseStates(SAMPLE_STATES, SAMPLE_TYPE_CODES)
}
