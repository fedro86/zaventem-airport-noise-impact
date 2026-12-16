/**
 * OpenSky client on a stubbed fetch: tests never reach the network (AGENTS.md > Tests).
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STUDY_BOUNDS } from '@/domain/airport'
import { fetchTraffic, parseState, parseStates, statesUrl } from '@/services/opensky'

const answer = (body: unknown, status = 200) => {
  const stub = vi
    .fn()
    .mockResolvedValue(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
    )
  vi.stubGlobal('fetch', stub)
  return stub
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** A full state vector, as OpenSky sends it with extended=1. */
const row = (over: Record<number, unknown> = {}) => {
  const base: unknown[] = [
    '4ca7b5',
    'RYR2LB  ',
    'Ireland',
    1765980000,
    1765980001,
    4.41,
    50.87,
    1600.2,
    false,
    125.3,
    250.1,
    12.4,
    null,
    1650.0,
    '1000',
    false,
    0,
    4,
  ]
  for (const [i, v] of Object.entries(over)) base[Number(i)] = v
  return base
}

describe('statesUrl', () => {
  it('asks for the study window with the emitter category', () => {
    const url = new URL(statesUrl())
    expect(url.origin + url.pathname).toBe('https://opensky-network.org/api/states/all')
    expect(url.searchParams.get('lamin')).toBe(String(STUDY_BOUNDS.south))
    expect(url.searchParams.get('lomin')).toBe(String(STUDY_BOUNDS.west))
    expect(url.searchParams.get('lamax')).toBe(String(STUDY_BOUNDS.north))
    expect(url.searchParams.get('lomax')).toBe(String(STUDY_BOUNDS.east))
    expect(url.searchParams.get('extended')).toBe('1')
  })
})

describe('parseState', () => {
  it('reads a full state vector', () => {
    expect(parseState(row())).toEqual({
      icao24: '4ca7b5',
      callsign: 'RYR2LB',
      lat: 50.87,
      lon: 4.41,
      altitudeM: 1600.2,
      onGround: false,
      velocityMps: 125.3,
      headingDeg: 250.1,
      verticalRateMps: 12.4,
      category: 4,
      typeCode: null,
    })
  })

  it('falls back to the geometric altitude and keeps missing fields as null', () => {
    const plane = parseState(row({ 1: null, 7: null, 9: null, 10: null, 11: null, 17: undefined }))
    expect(plane).toMatchObject({
      callsign: null,
      altitudeM: 1650,
      velocityMps: null,
      headingDeg: null,
      category: null,
    })
  })

  it('a short (non-extended) row has no category', () => {
    expect(parseState(row().slice(0, 17))?.category).toBeNull()
  })

  it('drops rows without an address or a usable position', () => {
    expect(parseState(row({ 0: null }))).toBeNull()
    expect(parseState(row({ 5: null }))).toBeNull()
    expect(parseState(row({ 6: 'north' }))).toBeNull()
    expect(parseState(row({ 6: 95 }))).toBeNull()
    expect(parseState('not a row')).toBeNull()
  })
})

describe('parseStates', () => {
  it('reads null states as nobody in the box', () => {
    expect(parseStates({ time: 1765980000, states: null })).toEqual({
      timeS: 1765980000,
      aircraft: [],
    })
  })

  it('keeps the good rows of a partial payload', () => {
    const result = parseStates({ time: 1, states: [row(), [], row({ 6: null }), 42] })
    expect(result.aircraft).toHaveLength(1)
  })

  it('refuses something that is not a states answer', () => {
    expect(() => parseStates([row()])).toThrow()
    expect(() => parseStates({ time: 1, states: 'none' })).toThrow()
    expect(() => parseStates(null)).toThrow()
  })
})

describe('fetchTraffic', () => {
  it("returns the aircraft in the app's own type", async () => {
    const stub = answer({ time: 1765980000, states: [row()] })
    const result = await fetchTraffic()
    expect(result.aircraft[0]?.icao24).toBe('4ca7b5')
    expect(String(stub.mock.calls[0]?.[0])).toBe(statesUrl())
  })

  it('reports malformed JSON as invalid', async () => {
    answer('<html>busy</html>')
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports a wrong shape as invalid', async () => {
    answer({ time: 1, states: {} })
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports rate limiting and server errors with their status', async () => {
    answer({}, 429)
    await expect(fetchTraffic()).rejects.toMatchObject({
      kind: 'http',
      status: 429,
      retryable: true,
    })
    answer({}, 503)
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'http', status: 503 })
  })

  it('reports an unreachable server as a network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'network' })
  })

  it('reports a server that never answers as a timeout', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_, reject) =>
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('', 'AbortError')),
            ),
          ),
      ),
    )
    const pending = fetchTraffic({ timeoutMs: 5000 })
    const check = expect(pending).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(5000)
    await check
  })
})
