/** OpenSky client on a stubbed fetch: the URL, the state-vector parser, and failures. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STUDY_WINDOW } from '@/domain/airport'
import { SAMPLE_AIRCRAFT } from '@/services/aircraftSample'
import { buildStatesUrl, fetchAircraft, parseStates } from '@/services/openSky'

const answer = (body: unknown, status = 200) =>
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
      ),
  )

afterEach(() => {
  vi.unstubAllGlobals()
})

// icao24, callsign, country, time_position, last_contact, lon, lat, baro_alt, on_ground,
// velocity, true_track, vertical_rate, sensors, geo_alt, squawk, spi, position_source, category
const airborne = [
  '44a832',
  'BEL3PG  ',
  'Belgium',
  1,
  1,
  4.4,
  50.88,
  600,
  false,
  85.2,
  244.5,
  6,
  null,
  640,
  '1000',
  false,
  0,
  4,
]
const grounded = [
  '4ca7b3',
  'RYR8QK',
  'Ireland',
  1,
  1,
  4.48,
  50.9,
  null,
  true,
  0,
  90,
  null,
  null,
  null,
  null,
  false,
  0,
  4,
]

describe('buildStatesUrl', () => {
  it('queries the study window, with categories', () => {
    const url = new URL(buildStatesUrl())
    expect(url.origin + url.pathname).toBe('https://opensky-network.org/api/states/all')
    expect(Number(url.searchParams.get('lamin'))).toBe(STUDY_WINDOW.south)
    expect(Number(url.searchParams.get('lamax'))).toBe(STUDY_WINDOW.north)
    expect(Number(url.searchParams.get('lomin'))).toBe(STUDY_WINDOW.west)
    expect(Number(url.searchParams.get('lomax'))).toBe(STUDY_WINDOW.east)
    expect(url.searchParams.get('extended')).toBe('1')
  })
})

describe('parseStates', () => {
  it('turns state vectors into aircraft', () => {
    expect(parseStates({ time: 1, states: [airborne, grounded] })).toEqual([
      {
        id: '44a832',
        callsign: 'BEL3PG',
        lat: 50.88,
        lon: 4.4,
        altitudeM: 640,
        onGround: false,
        speedMps: 85.2,
        headingDeg: 244.5,
        category: 4,
        typeCode: null,
      },
      {
        id: '4ca7b3',
        callsign: 'RYR8QK',
        lat: 50.9,
        lon: 4.48,
        altitudeM: 0,
        onGround: true,
        speedMps: 0,
        headingDeg: 90,
        category: 4,
        typeCode: null,
      },
    ])
  })

  it('falls back to the barometric altitude and keeps missing extras null', () => {
    const row = [...airborne]
    row[13] = null
    const short = ['abc123', null, 'Belgium', 1, 1, 4.5, 50.9, 1200, false]
    const [a, b] = parseStates({ states: [row, short] })
    expect(a!.altitudeM).toBe(600)
    expect(b).toMatchObject({
      callsign: null,
      altitudeM: 1200,
      speedMps: null,
      headingDeg: null,
      category: null,
    })
  })

  it('drops rows without a position, an id or an altitude in flight', () => {
    const noPos = [...airborne]
    noPos[5] = null
    const noAlt = [...airborne]
    noAlt[7] = null
    noAlt[13] = null
    expect(parseStates({ states: [noPos, noAlt, 'junk', ['', null], [...airborne]] })).toHaveLength(
      1,
    )
  })

  it('reads "no states" as an empty window', () => {
    expect(parseStates({ time: 1, states: null })).toEqual([])
    expect(parseStates({ time: 1 })).toEqual([])
  })

  it('refuses a payload of the wrong shape', () => {
    expect(() => parseStates([])).toThrow()
    expect(() => parseStates({ states: 'many' })).toThrow()
  })

  it('has a sample in the study window', () => {
    expect(SAMPLE_AIRCRAFT.length).toBeGreaterThan(10)
    for (const a of SAMPLE_AIRCRAFT) {
      expect(a.lat).toBeGreaterThan(STUDY_WINDOW.south)
      expect(a.lat).toBeLessThan(STUDY_WINDOW.north)
      expect(a.lon).toBeGreaterThan(STUDY_WINDOW.west)
      expect(a.lon).toBeLessThan(STUDY_WINDOW.east)
    }
  })
})

describe('fetchAircraft', () => {
  it('returns the parsed aircraft', async () => {
    answer({ time: 1, states: [airborne] })
    await expect(fetchAircraft()).resolves.toHaveLength(1)
  })

  it('reports rate limiting as an http error', async () => {
    answer('Too many requests', 429)
    await expect(fetchAircraft()).rejects.toMatchObject({ kind: 'http', status: 429 })
  })

  it('reports malformed JSON as invalid', async () => {
    answer('<html>')
    await expect(fetchAircraft()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchAircraft()).rejects.toMatchObject({ kind: 'network' })
  })
})
