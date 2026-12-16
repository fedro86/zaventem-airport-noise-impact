/**
 * OpenSky client on a stubbed fetch: tests never reach the network (AGENTS.md > Tests).
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STUDY_WINDOW, buildStatesUrl, fetchStates, parseStates } from '@/services/opensky'

const answer = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** A full state vector as OpenSky sends it with `extended=1`. */
const row = (overrides: Record<number, unknown> = {}) => {
  const base: unknown[] = [
    '4ca7b4 ',
    'RYR12AB ',
    'Ireland',
    1765900000,
    1765900001,
    4.42,
    50.88,
    1219.2,
    false,
    95.5,
    246.1,
    7.8,
    null,
    1280.2,
    '1000',
    false,
    0,
    4,
  ]
  for (const [index, value] of Object.entries(overrides)) base[Number(index)] = value
  return base
}

describe('buildStatesUrl', () => {
  it('asks states/all for the study window with categories', () => {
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

  it('takes any window', () => {
    const url = new URL(buildStatesUrl({ south: 1, west: 2, north: 3, east: 4 }))
    expect(url.searchParams.get('lamin')).toBe('1')
    expect(url.searchParams.get('lomax')).toBe('4')
  })
})

describe('parseStates', () => {
  it("turns a state vector into the app's Aircraft", () => {
    expect(parseStates({ time: 1765900005, states: [row()] })).toEqual({
      time: 1765900005,
      aircraft: [
        {
          id: '4ca7b4',
          callsign: 'RYR12AB',
          lat: 50.88,
          lon: 4.42,
          altitudeM: 1219.2,
          onGround: false,
          speedMs: 95.5,
          headingDeg: 246.1,
          verticalRateMs: 7.8,
          category: 4,
          typeCode: null,
          trail: [],
        },
      ],
    })
  })

  it('reads `states: null` as nobody in the window', () => {
    expect(parseStates({ time: 1, states: null })).toEqual({ time: 1, aircraft: [] })
    expect(parseStates({ time: 1 })).toEqual({ time: 1, aircraft: [] })
  })

  it('skips rows without an address or a position, and rows that are not lists', () => {
    const { aircraft } = parseStates({
      time: 1,
      states: [
        row({ 5: null }),
        row({ 6: 'x' }),
        row({ 0: null }),
        'junk',
        null,
        row({ 6: 91 }),
        row(),
      ],
    })
    expect(aircraft.map((a) => a.id)).toEqual(['4ca7b4'])
  })

  it('keeps partial rows: missing fields become null, a short row has no category', () => {
    const [aircraft] = parseStates({
      time: 1,
      states: [['abc123', null, 'Belgium', null, null, 4.5, 50.9, null, true]],
    }).aircraft
    expect(aircraft).toMatchObject({
      id: 'abc123',
      callsign: null,
      altitudeM: null,
      onGround: true,
      speedMs: null,
      headingDeg: null,
      category: null,
    })
  })

  it('falls back to the geometric altitude', () => {
    expect(parseStates({ time: 1, states: [row({ 7: null })] }).aircraft[0]!.altitudeM).toBe(1280.2)
  })

  it.each([null, [], 'states', { states: [] }, { time: 1, states: {} }])(
    'rejects a payload of the wrong shape: %j',
    (payload) => {
      expect(() => parseStates(payload)).toThrow()
    },
  )
})

describe('fetchStates', () => {
  it('returns the parsed snapshot', async () => {
    answer({ time: 5, states: [row()] })
    const snapshot = await fetchStates()
    expect(snapshot.aircraft).toHaveLength(1)
    const [url] = vi.mocked(fetch).mock.calls[0]!
    expect(String(url)).toContain('extended=1')
  })

  it('reports an empty window as an empty list', async () => {
    answer({ time: 5, states: null })
    await expect(fetchStates()).resolves.toEqual({ time: 5, aircraft: [] })
  })

  it('rejects malformed JSON as invalid', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>busy</html>')))
    await expect(fetchStates()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports rate limiting with its status', async () => {
    answer({}, 429)
    await expect(fetchStates()).rejects.toMatchObject({ kind: 'http', status: 429 })
  })

  it('reports an unreachable server as a network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchStates()).rejects.toMatchObject({ kind: 'network' })
  })

  it('times out when OpenSky does not answer', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) =>
            init.signal!.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            ),
          ),
      ),
    )
    const pending = expect(fetchStates({ timeoutMs: 1000 })).rejects.toMatchObject({
      kind: 'timeout',
    })
    await vi.advanceTimersByTimeAsync(1001)
    await pending
  })
})
