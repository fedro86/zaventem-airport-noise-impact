import { describe, expect, it, vi } from 'vitest'
import { EBBR_STUDY_BOUNDS } from '@/domain/boundaries'
import {
  OpenSkyError,
  buildOpenSkyUrl,
  fetchOpenSkyAircraft,
  mergeAircraftTracks,
  parseOpenSkyResponse,
} from '@/services/opensky'

function makeStateRow(overrides: Partial<Record<number, unknown>> = {}): unknown[] {
  const row: unknown[] = [
    '44ccc8', // 0 icao24
    'BEL214  ', // 1 callsign
    'Belgium', // 2 origin_country
    1_765_840_790, // 3 time_position
    1_765_840_800, // 4 last_contact
    4.42, // 5 longitude
    50.89, // 6 latitude
    420, // 7 baro_altitude
    false, // 8 on_ground
    92.5, // 9 velocity
    248.2, // 10 true_track
    10.4, // 11 vertical_rate
    null, // 12 sensors
    450, // 13 geo_altitude
    '1000', // 14 squawk
    false, // 15 spi
    0, // 16 position_source
    4, // 17 category
  ]
  for (const [index, value] of Object.entries(overrides)) {
    row[Number(index)] = value
  }
  return row
}

describe('opensky service', () => {
  it('builds the OpenSky states/all URL for the EBBR study window with extended=1', () => {
    const url = new URL(buildOpenSkyUrl(EBBR_STUDY_BOUNDS))
    expect(url.origin + url.pathname).toBe('https://opensky-network.org/api/states/all')
    expect(url.searchParams.get('lamin')).toBe(EBBR_STUDY_BOUNDS.lamin.toFixed(4))
    expect(url.searchParams.get('lamax')).toBe(EBBR_STUDY_BOUNDS.lamax.toFixed(4))
    expect(url.searchParams.get('lomin')).toBe(EBBR_STUDY_BOUNDS.lomin.toFixed(4))
    expect(url.searchParams.get('lomax')).toBe(EBBR_STUDY_BOUNDS.lomax.toFixed(4))
    expect(url.searchParams.get('extended')).toBe('1')
  })

  it('parses valid state vectors, trims callsigns, and drops malformed rows safely', () => {
    const result = parseOpenSkyResponse({
      time: 1_765_840_800,
      states: [
        makeStateRow(),
        makeStateRow({ 0: '44019a', 1: '   ', 13: null, 7: 800, 17: 6 }),
        ['bad-short-row'],
        makeStateRow({ 5: null, 6: null }), // missing position
        makeStateRow({ 6: 120 }), // out-of-range latitude
      ],
    })

    expect(result.time).toBe(1_765_840_800)
    expect(result.aircraft).toHaveLength(2)
    expect(result.droppedCount).toBe(3)

    expect(result.aircraft[0]).toMatchObject({
      icao24: '44ccc8',
      callsign: 'BEL214',
      altitudeM: 450,
      category: 4,
      onGround: false,
    })
    // Blank callsign falls back to uppercase ICAO24; missing geo_altitude uses baro_altitude
    expect(result.aircraft[1]).toMatchObject({
      icao24: '44019a',
      callsign: '44019A',
      altitudeM: 800,
      category: 6,
    })
  })

  it('handles empty airspace (`states: null` or `states: []`) without throwing', () => {
    expect(parseOpenSkyResponse({ time: 1_765_840_800, states: null }).aircraft).toEqual([])
    expect(parseOpenSkyResponse({ time: 1_765_840_800, states: [] }).aircraft).toEqual([])
  })

  it('throws an OpenSkyError on malformed top-level payloads', () => {
    expect(() => parseOpenSkyResponse(null)).toThrow(OpenSkyError)
    expect(() => parseOpenSkyResponse({ states: 'not-an-array' })).toThrow(OpenSkyError)
  })

  it('merges multi-poll positions into a short per-aircraft track history', () => {
    const poll1 = parseOpenSkyResponse({
      time: 1_765_840_800,
      states: [makeStateRow({ 4: 1_765_840_800, 5: 4.46, 6: 50.9 })],
    })
    const step1 = mergeAircraftTracks(new Map(), poll1.aircraft)
    expect(step1.aircraft[0]!.track).toHaveLength(1)

    const poll2 = parseOpenSkyResponse({
      time: 1_765_840_830,
      states: [makeStateRow({ 4: 1_765_840_830, 5: 4.43, 6: 50.89 })],
    })
    const step2 = mergeAircraftTracks(step1.history, poll2.aircraft)
    expect(step2.aircraft[0]!.track).toHaveLength(2)
    expect(step2.aircraft[0]!.track[1]!.lon).toBe(4.43)
  })

  it('handles HTTP errors, malformed JSON, and timeouts using mocked fetch', async () => {
    const http429 = vi.fn(async () => new Response('Too Many Requests', { status: 429 }))
    await expect(fetchOpenSkyAircraft({ fetchImpl: http429 })).rejects.toMatchObject({
      kind: 'http',
      status: 429,
    })

    const badJson = vi.fn(async () => new Response('{not-json', { status: 200 }))
    await expect(fetchOpenSkyAircraft({ fetchImpl: badJson })).rejects.toMatchObject({
      kind: 'parse',
    })

    const hangingFetch = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          )
        }),
    )
    await expect(
      fetchOpenSkyAircraft({ fetchImpl: hangingFetch, timeoutMs: 25 }),
    ).rejects.toMatchObject({ kind: 'timeout' })
  })
})
