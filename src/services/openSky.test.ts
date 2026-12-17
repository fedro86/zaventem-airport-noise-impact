/**
 * Tests for the OpenSky client on a stubbed fetch: tests never reach the network.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STUDY_WINDOW } from '@/domain/airport'
import { fetchStates, parseStates, statesUrl } from '@/services/openSky'

const answer = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })))

/** A full state vector (18 fields, extended). */
const row = (over: Record<number, unknown> = {}) => {
  const base: unknown[] = [
    '44A8C1',
    'BEL3LK  ',
    'Belgium',
    1766000000,
    1766000001,
    4.45,
    50.89,
    1000,
    false,
    100,
    245,
    5.08,
    null,
    1050,
    '1000',
    false,
    0,
    4,
  ]
  for (const [i, v] of Object.entries(over)) base[Number(i)] = v
  return base
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('statesUrl', () => {
  it('asks for the study window, with the emitter category', () => {
    const url = new URL(statesUrl(STUDY_WINDOW))
    expect(url.origin + url.pathname).toBe('https://opensky-network.org/api/states/all')
    expect(Number(url.searchParams.get('lamin'))).toBe(STUDY_WINDOW.south)
    expect(Number(url.searchParams.get('lomin'))).toBe(STUDY_WINDOW.west)
    expect(Number(url.searchParams.get('lamax'))).toBe(STUDY_WINDOW.north)
    expect(Number(url.searchParams.get('lomax'))).toBe(STUDY_WINDOW.east)
    expect(url.searchParams.get('extended')).toBe('1')
  })
})

describe('parseStates', () => {
  it('converts a state vector to the app’s units', () => {
    expect(parseStates({ time: 1766000005, states: [row()] })).toEqual({
      timeS: 1766000005,
      aircraft: [
        {
          icao24: '44a8c1',
          callsign: 'BEL3LK',
          typeCode: null,
          category: 4,
          position: [50.89, 4.45],
          altitudeFt: 3281,
          onGround: false,
          speedKt: 194,
          trackDeg: 245,
          verticalRateFpm: 1000,
        },
      ],
    })
  })

  it('reads `states: null` as an empty sky', () => {
    expect(parseStates({ time: 1, states: null })).toEqual({ timeS: 1, aircraft: [] })
  })

  it('drops rows it cannot place, keeps partial ones with nulls', () => {
    const { aircraft } = parseStates({
      time: 1,
      states: [
        row({ 5: null }), // no longitude
        row({ 0: 42 }), // no address
        'not a row',
        row({ 1: null, 7: null, 9: null, 10: null, 11: null, 17: undefined }),
        row({ 7: null, 13: 500 }).slice(0, 14), // short, geometric altitude only
      ],
    })
    expect(aircraft).toHaveLength(2)
    expect(aircraft[0]).toMatchObject({
      callsign: null,
      altitudeFt: 3445, // the geometric altitude, 1050 m
      speedKt: null,
      trackDeg: null,
      verticalRateFpm: null,
      category: null,
    })
    expect(aircraft[1]).toMatchObject({ altitudeFt: 1640, category: null })
  })

  it('refuses what is not a states answer', () => {
    expect(() => parseStates([])).toThrow()
    expect(() => parseStates({ states: [] })).toThrow()
    expect(() => parseStates({ time: 1, states: {} })).toThrow()
  })
})

describe('fetchStates', () => {
  it('returns the aircraft', async () => {
    answer({ time: 5, states: [row()] })
    await expect(fetchStates(STUDY_WINDOW)).resolves.toMatchObject({
      aircraft: [{ icao24: '44a8c1' }],
    })
  })

  it('reports malformed JSON as invalid', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 200 })))
    await expect(fetchStates(STUDY_WINDOW)).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports a refusal with its status', async () => {
    answer({}, 429)
    await expect(fetchStates(STUDY_WINDOW)).rejects.toMatchObject({ kind: 'http', status: 429 })
  })

  it('reports an unreachable server as a network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchStates(STUDY_WINDOW)).rejects.toMatchObject({ kind: 'network' })
  })

  it('gives up after its timeout', async () => {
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
    await expect(fetchStates(STUDY_WINDOW, { timeoutMs: 10 })).rejects.toMatchObject({
      kind: 'timeout',
    })
  })
})
