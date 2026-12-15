import { STUDY_BOUNDS, type BoundingBox } from '../domain/constants'
import type { AircraftRecord } from '../domain/noiseKernel'
import { fetchJsonWithTimeout, ServiceFetchError, type FetchJsonOptions } from './fetchUtils'

export interface OpenSkyParseResult {
  timeSec: number | null
  aircraft: AircraftRecord[]
  skippedCount: number
}

export function buildOpenSkyUrl(bounds: BoundingBox = STUDY_BOUNDS): string {
  const params = new URLSearchParams({
    lamin: String(bounds.lamin),
    lomin: String(bounds.lomin),
    lamax: String(bounds.lamax),
    lomax: String(bounds.lomax),
    extended: '1'
  })
  return `https://opensky-network.org/api/states/all?${params.toString()}`
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function asInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) ? value : null
}

function asCleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * Parses an OpenSky Network `/api/states/all` JSON response.
 * OpenSky state vector layout (indices):
 *  0: icao24 (string)
 *  1: callsign (string | null)
 *  2: origin_country (string)
 *  5: longitude (number | null)
 *  6: latitude (number | null)
 *  7: baro_altitude (number | null, meters)
 *  8: on_ground (boolean)
 *  9: velocity (number | null, m/s)
 * 10: true_track (number | null, degrees clockwise from north)
 * 11: vertical_rate (number | null, m/s)
 * 13: geo_altitude (number | null, meters)
 * 17: category (integer 0–20, present when extended=1)
 */
export function parseOpenSkyPayload(raw: unknown): OpenSkyParseResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ServiceFetchError('parse', 'Malformed OpenSky payload: expected a JSON object.')
  }

  const obj = raw as Record<string, unknown>
  const timeSec = asNumber(obj.time)

  if (obj.states === null || obj.states === undefined) {
    return { timeSec, aircraft: [], skippedCount: 0 }
  }

  if (!Array.isArray(obj.states)) {
    throw new ServiceFetchError('parse', 'Malformed OpenSky payload: "states" must be an array or null.')
  }

  const aircraft: AircraftRecord[] = []
  let skippedCount = 0

  for (const row of obj.states) {
    if (!Array.isArray(row) || row.length < 9) {
      skippedCount++
      continue
    }

    const icao24 = asCleanString(row[0]).toLowerCase()
    const lon = asNumber(row[5])
    const lat = asNumber(row[6])

    if (!icao24 || lon === null || lat === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      skippedCount++
      continue
    }

    const callsign = asCleanString(row[1]) || icao24.toUpperCase()
    const originCountry = asCleanString(row[2]) || 'Unknown'
    const baroAlt = asNumber(row[7])
    const onGround = Boolean(row[8])
    const velocityMs = asNumber(row[9])
    const headingDeg = asNumber(row[10])
    const verticalRateMs = asNumber(row[11])
    const geoAlt = asNumber(row[13])
    const emitterCategory = row.length > 17 ? asInteger(row[17]) : null

    const altitudeM = onGround ? 0 : (geoAlt ?? baroAlt)

    aircraft.push({
      icao24,
      callsign,
      originCountry,
      lat,
      lon,
      altitudeM,
      onGround,
      velocityMs,
      headingDeg,
      verticalRateMs,
      emitterCategory,
      icaoType: null
    })
  }

  return { timeSec, aircraft, skippedCount }
}

export interface FetchOpenSkyOptions extends FetchJsonOptions {
  bounds?: BoundingBox
}

export async function fetchOpenSkyAircraft(
  options: FetchOpenSkyOptions = {}
): Promise<OpenSkyParseResult> {
  const url = buildOpenSkyUrl(options.bounds)
  const raw = await fetchJsonWithTimeout(url, options)
  return parseOpenSkyPayload(raw)
}
