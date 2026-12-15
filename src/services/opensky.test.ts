import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildStatesUrl, fetchStates, parseStates, parseStateVector } from '@/services/opensky'
import { FetchError } from '@/services/http'
import { jsonResponse, openSkyPayload } from '@/__tests__/fixtures/payloads'

afterEach(() => {
  vi.useRealTimers()
})

describe('buildStatesUrl', () => {
  it('queries states/all for the study window, with the emitter category', () => {
    const url = new URL(buildStatesUrl())
    expect(url.origin + url.pathname).toBe('https://opensky-network.org/api/states/all')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      lamin: '50.6',
      lomin: '4',
      lamax: '51.2',
      lomax: '5',
      extended: '1',
    })
  })
})

describe('parseStateVector', () => {
  it('maps the documented indices', () => {
    const a = parseStateVector(openSkyPayload.states[1])
    expect(a).toEqual({
      icao24: '34664e',
      callsign: 'BCS5AY',
      originCountry: 'Spain',
      lat: 50.8768,
      lon: 4.1679,
      altitudeM: 3322.32,
      onGround: false,
      velocityMs: 168.85,
      trackDeg: 53.55,
      verticalRateMs: -7.8,
      category: 6,
      typeCode: null,
      positionTime: 1797372643,
    })
  })

  it('puts aircraft on the ground at 0 m', () => {
    const a = parseStateVector(openSkyPayload.states[0])!
    expect(a.onGround).toBe(true)
    expect(a.altitudeM).toBe(0)
  })

  it('falls back to barometric altitude and lower-cases the address', () => {
    const a = parseStateVector(openSkyPayload.states[4])!
    expect(a.icao24).toBe('40768b')
    expect(a.altitudeM).toBe(900)
    expect(a.category).toBeNull() // short row: no index 17
  })

  it('rejects rows without a position or identity, and non-arrays', () => {
    expect(parseStateVector(openSkyPayload.states[2])).toBeNull()
    expect(parseStateVector('x')).toBeNull()
    expect(parseStateVector([null, 'X', 'Y', 0, 0, 4.4, 50.9])).toBeNull()
    expect(parseStateVector(['abc', 'X', 'Y', 0, 0, 400, 50.9])).toBeNull()
  })
})

describe('parseStates', () => {
  it('keeps usable rows and counts the others', () => {
    const result = parseStates(openSkyPayload)
    expect(result.time).toBe(1797372643)
    expect(result.aircraft.map((a) => a.icao24)).toEqual(['44ce77', '34664e', '40768b'])
    expect(result.skipped).toBe(2)
  })

  it('reads states: null (empty sky) as no aircraft', () => {
    expect(parseStates({ time: 1, states: null })).toEqual({ time: 1, aircraft: [], skipped: 0 })
    expect(parseStates({})).toEqual({ time: null, aircraft: [], skipped: 0 })
  })

  it('refuses payloads that are not an object or whose states are not a list', () => {
    expect(() => parseStates(null)).toThrow(FetchError)
    expect(() => parseStates([1, 2])).toThrow(FetchError)
    expect(() => parseStates({ states: 'nope' })).toThrow(/not a list/)
  })
})

describe('fetchStates', () => {
  it('returns parsed aircraft from a mocked fetch', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(openSkyPayload))
    const result = await fetchStates({ fetchImpl })
    expect(fetchImpl).toHaveBeenCalledWith(buildStatesUrl(), expect.any(Object))
    expect(result.aircraft).toHaveLength(3)
  })

  it('turns HTTP errors into FetchError("http")', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(
        { error: 'Too many requests' },
        { status: 429, statusText: 'Too Many Requests' },
      ),
    )
    await expect(fetchStates({ fetchImpl })).rejects.toMatchObject({
      kind: 'http',
      status: 429,
      message: 'HTTP 429 Too Many Requests',
    })
  })

  it('turns network failures into FetchError("network")', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(fetchStates({ fetchImpl })).rejects.toMatchObject({ kind: 'network' })
  })

  it('turns malformed JSON into FetchError("parse")', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse('{"states": ['))
    await expect(fetchStates({ fetchImpl })).rejects.toMatchObject({ kind: 'parse' })
  })

  it('gives up after the timeout', async () => {
    vi.useFakeTimers()
    const fetchImpl = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError')),
          )
        }),
    )
    const pending = fetchStates({ fetchImpl, timeoutMs: 5000 })
    const assertion = expect(pending).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(5000)
    await assertion
  })
})
