/**
 * Tests for the OpenSky client on a stubbed fetch: tests never reach the network.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STUDY_WINDOW } from '@/domain/airport'
import {
  OPENSKY_STATES_URL,
  fetchTraffic,
  parseStates,
  sampleTraffic,
  statesUrl,
} from '@/services/opensky'
import { SAMPLE_STATES } from '@/services/openskySample'

const answer = (body: unknown, status = 200) => {
  const fetch = vi
    .fn()
    .mockResolvedValue(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
    )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

/** A full 18-field state vector. */
const row = (overrides: Record<number, unknown> = {}) => {
  const base: unknown[] = [
    '4ca7b4',
    'EIN3BP  ',
    'Ireland',
    1797460000,
    1797460001,
    4.41,
    50.88,
    1200,
    false,
    95.5,
    246.1,
    7.8,
    null,
    1230,
    '1000',
    false,
    0,
    4,
  ]
  for (const [i, v] of Object.entries(overrides)) base[Number(i)] = v
  return base
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('statesUrl', () => {
  it('asks for the study window, with the emitter category', () => {
    const url = new URL(statesUrl())
    expect(`${url.origin}${url.pathname}`).toBe(OPENSKY_STATES_URL)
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
  it("turns a state vector into the app's aircraft", () => {
    expect(parseStates({ time: 1797460000, states: [row()] })).toEqual({
      time: 1797460000,
      aircraft: [
        {
          icao24: '4ca7b4',
          callsign: 'EIN3BP',
          country: 'Ireland',
          lat: 50.88,
          lon: 4.41,
          altitudeM: 1230,
          onGround: false,
          speedMps: 95.5,
          headingDeg: 246.1,
          verticalRateMps: 7.8,
          category: 4,
          typeCode: null,
        },
      ],
    })
  })

  it('reads `states: null` (nobody in the box) and a missing list as empty', () => {
    expect(parseStates({ time: 1, states: null }).aircraft).toEqual([])
    expect(parseStates({ time: 1 }).aircraft).toEqual([])
  })

  it('skips rows without a position or an id, keeps short and partial rows', () => {
    const { aircraft } = parseStates({
      time: 1,
      states: [
        row({ 5: null }),
        row({ 6: 'north' }),
        row({ 0: '' }),
        row({ 6: 123 }),
        'not a row',
        row().slice(0, 9),
        row({ 13: null, 9: null, 10: null }),
      ],
    })
    expect(aircraft).toHaveLength(2)
    expect(aircraft[0]).toMatchObject({ altitudeM: 1200, category: null, speedMps: null })
    expect(aircraft[1]).toMatchObject({ altitudeM: 1200, speedMps: null, headingDeg: null })
  })

  it('adds type codes from a lookup', () => {
    const { aircraft } = parseStates({ states: [row()] }, { '4ca7b4': 'A320' })
    expect(aircraft[0]!.typeCode).toBe('A320')
  })

  it('rejects an answer that is not a states object', () => {
    expect(() => parseStates([])).toThrow()
    expect(() => parseStates(null)).toThrow()
    expect(() => parseStates({ states: 'many' })).toThrow()
  })
})

describe('sampleTraffic', () => {
  it('runs the bundled sample through the same parser, every aircraft kept', () => {
    const sample = sampleTraffic()
    expect(sample.aircraft).toHaveLength(SAMPLE_STATES.states.length)
    expect(sample.aircraft.some((a) => a.typeCode)).toBe(true)
    expect(sample.aircraft.some((a) => a.onGround)).toBe(true)
  })
})

describe('fetchTraffic', () => {
  it('returns the parsed traffic', async () => {
    const fetch = answer({ time: 5, states: [row()] })
    await expect(fetchTraffic()).resolves.toMatchObject({ time: 5, aircraft: [{ lat: 50.88 }] })
    expect(String(fetch.mock.calls[0]![0])).toBe(statesUrl())
  })

  it('reports a rate limit and a server error with their status', async () => {
    answer('Too many requests', 429)
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'http', status: 429 })
    answer({}, 503)
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'http', status: 503 })
  })

  it('reports malformed JSON and a wrong shape as invalid', async () => {
    answer('{"states": [')
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'invalid' })
    answer({ states: 42 })
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports an unreachable server as a network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchTraffic()).rejects.toMatchObject({ kind: 'network' })
  })

  it('gives up after the timeout', async () => {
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
    const pending = expect(fetchTraffic()).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(10_001)
    await pending
  })
})
