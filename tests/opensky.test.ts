import { describe, expect, it, vi } from 'vitest'
import { buildStatesUrl, fetchStates, parseStates, parseStateVector } from '../src/lib/opensky'
import { STUDY_BBOX } from '../src/lib/geo'
import { FetchError } from '../src/lib/http'
import { hangingFetch, jsonResponse, mockFetch } from './helpers'

function stateRow(overrides: Record<number, unknown> = {}): unknown[] {
  const row: unknown[] = [
    '44a1b2', 'BEL7HC  ', 'Belgium', 1765800000, 1765800001,
    4.40, 50.88, 914.4, false, 85.5, 245.3, 10.2, null, 960.1, '1000', false, 0, 4
  ]
  for (const [i, v] of Object.entries(overrides)) row[Number(i)] = v
  return row
}

describe('buildStatesUrl', () => {
  it('queries states/all for the study window with categories', () => {
    const url = new URL(buildStatesUrl())
    expect(url.origin + url.pathname).toBe('https://opensky-network.org/api/states/all')
    expect(Number(url.searchParams.get('lamin'))).toBeCloseTo(STUDY_BBOX.lamin)
    expect(Number(url.searchParams.get('lomin'))).toBeCloseTo(STUDY_BBOX.lomin)
    expect(Number(url.searchParams.get('lamax'))).toBeCloseTo(STUDY_BBOX.lamax)
    expect(Number(url.searchParams.get('lomax'))).toBeCloseTo(STUDY_BBOX.lomax)
    expect(url.searchParams.get('extended')).toBe('1')
  })

  it('accepts a custom box', () => {
    const url = new URL(buildStatesUrl({ lamin: 1, lomin: 2, lamax: 3, lomax: 4 }))
    expect(url.searchParams.get('lamin')).toBe('1.0000')
    expect(url.searchParams.get('lomax')).toBe('4.0000')
  })
})

describe('parseStateVector', () => {
  it('maps the documented indices', () => {
    const a = parseStateVector(stateRow())!
    expect(a).toMatchObject({
      icao24: '44a1b2',
      callsign: 'BEL7HC',
      originCountry: 'Belgium',
      lat: 50.88,
      lon: 4.40,
      altitudeM: 914.4,
      onGround: false,
      velocityMs: 85.5,
      trackDeg: 245.3,
      verticalRateMs: 10.2,
      category: 4,
      typeCode: null
    })
  })

  it('falls back to geometric altitude and forces 0 on the ground', () => {
    expect(parseStateVector(stateRow({ 7: null }))!.altitudeM).toBe(960.1)
    expect(parseStateVector(stateRow({ 8: true }))!.altitudeM).toBe(0)
    expect(parseStateVector(stateRow({ 7: null, 13: null }))!.altitudeM).toBe(0)
  })

  it('drops rows without a usable position or id', () => {
    expect(parseStateVector(stateRow({ 5: null }))).toBeNull()
    expect(parseStateVector(stateRow({ 6: 'x' }))).toBeNull()
    expect(parseStateVector(stateRow({ 6: 123 }))).toBeNull()
    expect(parseStateVector(stateRow({ 0: '' }))).toBeNull()
    expect(parseStateVector('nope')).toBeNull()
  })

  it('tolerates short rows (no extended category) and blank callsigns', () => {
    const a = parseStateVector(stateRow({ 1: '   ' }).slice(0, 17))!
    expect(a.category).toBeNull()
    expect(a.callsign).toBeNull()
  })
})

describe('parseStates', () => {
  it('parses valid rows and counts skipped ones', () => {
    const result = parseStates({ time: 1765800000, states: [stateRow(), stateRow({ 5: null }), 42] })
    expect(result.time).toBe(1765800000)
    expect(result.aircraft).toHaveLength(1)
    expect(result.skipped).toBe(2)
  })

  it('treats states: null as an empty sky', () => {
    expect(parseStates({ time: 1, states: null })).toEqual({ time: 1, aircraft: [], skipped: 0 })
    expect(parseStates({})).toEqual({ time: null, aircraft: [], skipped: 0 })
  })

  it('rejects malformed payloads', () => {
    expect(() => parseStates(null)).toThrow(FetchError)
    expect(() => parseStates([1, 2])).toThrow(FetchError)
    expect(() => parseStates({ states: 'x' })).toThrow(/not a list/)
  })
})

describe('fetchStates', () => {
  it('fetches and parses through a mocked fetch', async () => {
    const fetch = mockFetch(() => jsonResponse({ time: 5, states: [stateRow()] }))
    const result = await fetchStates()
    expect(fetch).toHaveBeenCalledOnce()
    expect(String(fetch.mock.calls[0]![0])).toContain('states/all')
    expect(result.aircraft[0]!.icao24).toBe('44a1b2')
  })

  it('reports HTTP errors', async () => {
    mockFetch(() => jsonResponse({ error: 'rate limited' }, 429))
    await expect(fetchStates()).rejects.toMatchObject({ kind: 'http', status: 429 })
  })

  it('reports malformed JSON and empty bodies', async () => {
    mockFetch(() => jsonResponse('{"time": 1, "states": ['))
    await expect(fetchStates()).rejects.toMatchObject({ kind: 'parse' })
    mockFetch(() => jsonResponse(''))
    await expect(fetchStates()).rejects.toMatchObject({ kind: 'empty' })
  })

  it('reports network failures', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }))
    await expect(fetchStates()).rejects.toMatchObject({ kind: 'network' })
  })

  it('times out', async () => {
    vi.useFakeTimers()
    try {
      hangingFetch()
      const pending = fetchStates(undefined, { timeoutMs: 1000 })
      const assertion = expect(pending).rejects.toMatchObject({ kind: 'timeout' })
      await vi.advanceTimersByTimeAsync(1001)
      await assertion
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('recorded OpenSky payload', () => {
  it('parses a real states/all response for the study window', async () => {
    const { default: payload } = await import('./fixtures/opensky-states.json')
    const result = parseStates(payload)
    expect(result.time).toBe(payload.time)
    expect(result.aircraft.length + result.skipped).toBe(payload.states.length)
    for (const a of result.aircraft) {
      expect(a.icao24).toMatch(/^[0-9a-f]{6}$/)
      expect(a.lat).toBeGreaterThan(STUDY_BBOX.lamin - 0.1)
      expect(a.lon).toBeLessThan(STUDY_BBOX.lomax + 0.1)
      expect(a.callsign === null || a.callsign === a.callsign.trim()).toBe(true)
    }
  })
})
