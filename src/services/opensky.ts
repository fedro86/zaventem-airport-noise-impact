/**
 * SERVICE — OpenSky Network `states/all` client for the Brussels Airport (EBBR) study window.
 * Imported only by views/ (enforced by dependency-cruiser).
 */
import { EBBR_STUDY_BOUNDS } from '@/domain/boundaries'
import type { AircraftState, AircraftTrackPoint, StudyBounds } from '@/domain/types'

export const OPENSKY_BASE_URL = 'https://opensky-network.org/api/states/all'
export const DEFAULT_OPENSKY_TIMEOUT_MS = 10_000
const MAX_TRACK_POINTS = 8
const MAX_TRACK_AGE_SEC = 300

export interface OpenSkyParseResult {
  time: number | null
  aircraft: AircraftState[]
  droppedCount: number
}

export interface FetchOpenSkyOptions {
  bounds?: StudyBounds
  timeoutMs?: number
  fetchImpl?: typeof fetch
  signal?: AbortSignal
}

export class OpenSkyError extends Error {
  readonly kind: 'timeout' | 'http' | 'network' | 'parse'
  readonly status?: number

  constructor(message: string, kind: 'timeout' | 'http' | 'network' | 'parse', status?: number) {
    super(message)
    this.name = 'OpenSkyError'
    this.kind = kind
    this.status = status
  }
}

export function buildOpenSkyUrl(bounds: StudyBounds = EBBR_STUDY_BOUNDS): string {
  const params = new URLSearchParams({
    lamin: bounds.lamin.toFixed(4),
    lomin: bounds.lomin.toFixed(4),
    lamax: bounds.lamax.toFixed(4),
    lomax: bounds.lomax.toFixed(4),
    extended: '1',
  })
  return `${OPENSKY_BASE_URL}?${params.toString()}`
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * Parses an OpenSky `/api/states/all` JSON payload into normalized AircraftState objects.
 * Tolerates `states: null` (empty airspace), drops malformed rows, and never throws on partial data.
 */
export function parseOpenSkyResponse(payload: unknown): OpenSkyParseResult {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new OpenSkyError('Malformed OpenSky payload: expected a JSON object.', 'parse')
  }

  const record = payload as Record<string, unknown>
  const time = asFiniteNumber(record.time)

  if (record.states === null || record.states === undefined) {
    return { time, aircraft: [], droppedCount: 0 }
  }

  if (!Array.isArray(record.states)) {
    throw new OpenSkyError('Malformed OpenSky payload: `states` must be an array or null.', 'parse')
  }

  const aircraft: AircraftState[] = []
  let droppedCount = 0

  for (const row of record.states) {
    if (!Array.isArray(row) || row.length < 11) {
      droppedCount++
      continue
    }

    const icao24 = asNonEmptyString(row[0])?.toLowerCase()
    const lon = asFiniteNumber(row[5])
    const lat = asFiniteNumber(row[6])

    if (
      !icao24 ||
      lat === null ||
      lon === null ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      droppedCount++
      continue
    }

    const callsign = asNonEmptyString(row[1]) ?? icao24.toUpperCase()
    const originCountry = asNonEmptyString(row[2]) ?? 'Unknown'
    const lastContact = asFiniteNumber(row[4]) ?? time ?? Math.floor(Date.now() / 1000)
    const baroAltitude = asFiniteNumber(row[7])
    const onGround = Boolean(row[8])
    const velocityMs = asFiniteNumber(row[9])
    const trueTrackDeg = asFiniteNumber(row[10])
    const verticalRateMs = asFiniteNumber(row[11])
    const geoAltitude = row.length > 13 ? asFiniteNumber(row[13]) : null
    const rawCategory = row.length > 17 ? asFiniteNumber(row[17]) : null
    const category =
      rawCategory !== null && Number.isInteger(rawCategory) && rawCategory >= 0 && rawCategory <= 20
        ? rawCategory
        : null

    const altitudeM = geoAltitude ?? baroAltitude

    const point: AircraftTrackPoint = {
      lat,
      lon,
      altitudeM,
      timestamp: lastContact,
    }

    aircraft.push({
      icao24,
      callsign,
      originCountry,
      lat,
      lon,
      altitudeM,
      onGround,
      velocityMs,
      trueTrackDeg,
      verticalRateMs,
      category,
      typeCode: null,
      lastContact,
      track: [point],
    })
  }

  return { time, aircraft, droppedCount }
}

/**
 * Merges incoming live positions into a short per-aircraft track history (used across 30s polls).
 */
export function mergeAircraftTracks(
  previous: Map<string, AircraftTrackPoint[]>,
  incoming: AircraftState[],
): { aircraft: AircraftState[]; history: Map<string, AircraftTrackPoint[]> } {
  const nextHistory = new Map<string, AircraftTrackPoint[]>()

  const merged = incoming.map((item) => {
    const prior = previous.get(item.icao24) ?? []
    const currentPoint: AircraftTrackPoint = {
      lat: item.lat,
      lon: item.lon,
      altitudeM: item.altitudeM,
      timestamp: item.lastContact,
    }

    const cutoff = item.lastContact - MAX_TRACK_AGE_SEC
    const freshPrior = prior.filter((pt) => pt.timestamp >= cutoff)
    const lastPrior = freshPrior[freshPrior.length - 1]
    const moved =
      !lastPrior ||
      Math.abs(lastPrior.lat - currentPoint.lat) > 0.0002 ||
      Math.abs(lastPrior.lon - currentPoint.lon) > 0.0002

    const track = moved
      ? [...freshPrior, currentPoint].slice(-MAX_TRACK_POINTS)
      : freshPrior.length > 0
        ? freshPrior
        : [currentPoint]

    nextHistory.set(item.icao24, track)
    return { ...item, track }
  })

  return { aircraft: merged, history: nextHistory }
}

/**
 * Fetches live aircraft state vectors around EBBR from OpenSky Network.
 */
export async function fetchOpenSkyAircraft(
  options: FetchOpenSkyOptions = {},
): Promise<OpenSkyParseResult> {
  const {
    bounds = EBBR_STUDY_BOUNDS,
    timeoutMs = DEFAULT_OPENSKY_TIMEOUT_MS,
    fetchImpl = fetch,
    signal,
  } = options

  const controller = new AbortController()
  let timedOut = false

  const onExternalAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) {
      throw new OpenSkyError('OpenSky request was cancelled.', 'network')
    }
    signal.addEventListener('abort', onExternalAbort, { once: true })
  }

  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    const response = await fetchImpl(buildOpenSkyUrl(bounds), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })

    if (!response.ok) {
      const hint =
        response.status === 429
          ? 'OpenSky rate limit reached (HTTP 429).'
          : `OpenSky responded with HTTP ${response.status}.`
      throw new OpenSkyError(hint, 'http', response.status)
    }

    let json: unknown
    try {
      json = await response.json()
    } catch {
      throw new OpenSkyError('OpenSky returned malformed JSON.', 'parse')
    }

    return parseOpenSkyResponse(json)
  } catch (error) {
    if (error instanceof OpenSkyError) throw error
    if (timedOut) {
      throw new OpenSkyError(`OpenSky request timed out after ${timeoutMs} ms.`, 'timeout')
    }
    const reason = error instanceof Error ? error.message : 'Network failure'
    throw new OpenSkyError(`Could not reach OpenSky Network (${reason}).`, 'network')
  } finally {
    clearTimeout(timer)
    if (signal) signal.removeEventListener('abort', onExternalAbort)
  }
}
