/**
 * The OpenSky client on a stubbed fetch: tests never reach the network (AGENTS.md > Tests).
 * The parser against full, partial, empty and malformed payloads; the failures by kind.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STUDY_WINDOW } from '@/domain/airport'
import { HttpError } from '@/services/http'
import { buildStatesUrl, fetchTraffic, parseState, parseStates } from '@/services/opensky'

const answer = (body: string, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** A state vector as OpenSky sends it with extended=1 (18 fields). */
const ROW = [
  '3c71a1',
  'BCS262  ',
  'Germany',
  1797457916,
  1797457916,
  4.4504,
  50.8977,
  335.28,
  false,
  76.68,
  245.84,
  15.61,
  null,
  388.62,
  '4401',
  false,
  0,
  6,
]

describe('buildStatesUrl', () => {
  it('asks for the study window with the emitter category', () => {
    const url = new URL(buildStatesUrl())
    expect(url.origin + url.pathname).toBe('https://opensky-network.org/api/states/all')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      lamin: String(STUDY_WINDOW.south),
      lomin: String(STUDY_WINDOW.west),
      lamax: String(STUDY_WINDOW.north),
      lomax: String(STUDY_WINDOW.east),
      extended: '1',
    })
  })
})

describe('parseStates', () => {
  it('turns a state vector into an aircraft', () => {
    expect(parseStates({ time: 1797457917, states: [ROW] })).toEqual({
      time: 1797457917,
      aircraft: [
        {
          icao24: '3c71a1',
          callsign: 'BCS262',
          lat: 50.8977,
          lon: 4.4504,
          altitudeM: 335.28,
          onGround: false,
          velocityMs: 76.68,
          trackDeg: 245.84,
          verticalRateMs: 15.61,
          category: 6,
          typeCode: null,
        },
      ],
    })
  })

  it('reads `states: null` and a missing list as no aircraft', () => {
    expect(parseStates({ time: 1, states: null })).toEqual({ time: 1, aircraft: [] })
    expect(parseStates({})).toEqual({ time: null, aircraft: [] })
  })

  it('drops rows without a position and keeps the rest of a partial payload', () => {
    const noPosition = [...ROW]
    noPosition[5] = null
    const short = ['abc123', null, 'Belgium', 1, 1, 4.5, 50.9]
    const { aircraft } = parseStates({ time: 1, states: [noPosition, 'junk', short, ROW] })
    expect(aircraft.map((a) => a.icao24)).toEqual(['abc123', '3c71a1'])
    expect(aircraft[0]).toMatchObject({
      callsign: null,
      altitudeM: null,
      velocityMs: null,
      category: null,
    })
  })

  it('falls back on the geometric altitude', () => {
    const row = [...ROW]
    row[7] = null
    expect(parseState(row)?.altitudeM).toBe(388.62)
  })

  it('refuses a payload of the wrong shape', () => {
    expect(() => parseStates([ROW])).toThrow()
    expect(() => parseStates({ states: 'none' })).toThrow()
    expect(() => parseStates(null)).toThrow()
  })
})

describe('fetchTraffic', () => {
  it('returns the snapshot', async () => {
    answer(JSON.stringify({ time: 5, states: [ROW] }))
    const snapshot = await fetchTraffic()
    expect(snapshot.aircraft).toHaveLength(1)
    expect(vi.mocked(fetch).mock.calls[0]![0]).toBe(buildStatesUrl())
  })

  it('reports a non-OK answer with its status', async () => {
    answer('{}', 429)
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'http', status: 429 })
  })

  it('reports malformed JSON as invalid', async () => {
    answer('{"time": 1, "states": [')
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports an unreachable server (CORS, offline) as a network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'network' })
  })

  it('times out', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) =>
            init.signal!.addEventListener('abort', () =>
              reject(new DOMException('', 'AbortError')),
            ),
          ),
      ),
    )
    const pending = fetchTraffic()
    const settled = expect(pending).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(12_000)
    await settled
    await expect(pending).rejects.toBeInstanceOf(HttpError)
  })
})
