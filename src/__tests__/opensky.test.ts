import { describe, expect, it, vi } from 'vitest'
import { buildStatesUrl, fetchStates, mergeHistory, parseStates, parseStateVector, type Aircraft } from '../lib/opensky'
import { loadSample } from '../lib/sample'
import { FetchError } from '../lib/http'
import { hangingFetch, jsonResponse } from './helpers'

function row(overrides: Record<number, unknown> = {}): unknown[] {
  const r: unknown[] = ['44CE71', 'BEL3NZ  ', 'Belgium', 1, 2, 4.42, 50.9, 900, false, 85, 245, 11, null, 930, '1000', false, 0, 4]
  for (const [i, v] of Object.entries(overrides)) r[Number(i)] = v
  return r
}

describe('buildStatesUrl', () => {
  it('queries states/all for the study window with extended categories', () => {
    const url = new URL(buildStatesUrl({ lamin: 50, lomin: 4, lamax: 51, lomax: 5 }))
    expect(url.origin + url.pathname).toBe('https://opensky-network.org/api/states/all')
    expect(Object.fromEntries(url.searchParams)).toEqual({ lamin: '50', lomin: '4', lamax: '51', lomax: '5', extended: '1' })
  })
})

describe('parseStateVector', () => {
  it('maps the positional fields', () => {
    const a = parseStateVector(row(), { '44ce71': 'A320' })!
    expect(a).toMatchObject({
      icao24: '44ce71', callsign: 'BEL3NZ', originCountry: 'Belgium', lat: 50.9, lon: 4.42,
      altitude: 900, onGround: false, velocity: 85, track: 245, verticalRate: 11, category: 4, typeCode: 'A320', lastContact: 2
    })
  })

  it('falls back to geometric altitude and clamps ground aircraft to 0', () => {
    expect(parseStateVector(row({ 7: null }))!.altitude).toBe(930)
    expect(parseStateVector(row({ 8: true }))!.altitude).toBe(0)
  })

  it('accepts rows without the category column (non-extended responses)', () => {
    const r = row().slice(0, 17)
    expect(parseStateVector(r)!.category).toBeNull()
  })

  it('rejects rows without a usable position or id', () => {
    expect(parseStateVector(row({ 5: null }))).toBeNull()
    expect(parseStateVector(row({ 6: 'x' }))).toBeNull()
    expect(parseStateVector(row({ 6: 95 }))).toBeNull()
    expect(parseStateVector(row({ 0: '' }))).toBeNull()
    expect(parseStateVector(['44ce71'])).toBeNull()
    expect(parseStateVector({})).toBeNull()
  })
})

describe('parseStates', () => {
  it('parses valid rows and counts skipped ones', () => {
    const result = parseStates({ time: 100, states: [row(), row({ 5: null }), 'junk'] })
    expect(result.time).toBe(100)
    expect(result.aircraft).toHaveLength(1)
    expect(result.skipped).toBe(2)
  })

  it('treats states: null as an empty sky', () => {
    expect(parseStates({ time: 1, states: null })).toEqual({ time: 1, aircraft: [], skipped: 0 })
    expect(parseStates({}).aircraft).toEqual([])
  })

  it('throws a parse error on malformed payloads', () => {
    expect(() => parseStates(null)).toThrow(FetchError)
    expect(() => parseStates([1, 2])).toThrow(/not an object/)
    expect(() => parseStates({ states: 'nope' })).toThrow(/no states list/)
  })
})

describe('fetchStates', () => {
  it('fetches and parses', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ time: 5, states: [row()] }))
    const result = await fetchStates({ fetchImpl })
    expect(result.aircraft[0]!.icao24).toBe('44ce71')
    expect(String((fetchImpl.mock.calls[0] as unknown[])[0])).toContain('states/all')
  })

  it('reports HTTP errors such as rate limiting', async () => {
    const fetchImpl = vi.fn(async () => new Response('slow down', { status: 429 }))
    await expect(fetchStates({ fetchImpl })).rejects.toMatchObject({ kind: 'http', status: 429 })
  })

  it('reports network failures', async () => {
    const fetchImpl = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    await expect(fetchStates({ fetchImpl })).rejects.toMatchObject({ kind: 'network' })
  })

  it('reports malformed JSON', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse('{"states": [', {}))
    await expect(fetchStates({ fetchImpl })).rejects.toMatchObject({ kind: 'parse' })
  })

  it('times out', async () => {
    vi.useFakeTimers()
    const p = fetchStates({ fetchImpl: hangingFetch(), timeoutMs: 500 })
    const assertion = expect(p).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(600)
    await assertion
  })
})

describe('mergeHistory', () => {
  it('keeps earlier positions of aircraft that moved', () => {
    const a = parseStateVector(row())!
    const moved: Aircraft = { ...a, lat: 50.95 }
    const merged = mergeHistory([a], [moved])
    expect(merged[0]!.history).toEqual([{ lat: 50.9, lon: 4.42, altitude: 900 }])
    expect(mergeHistory([a], [{ ...a }])[0]!.history).toEqual([])
  })
})

describe('bundled sample', () => {
  it('parses through the same OpenSky parser', () => {
    const sample = loadSample()
    expect(sample.aircraft.length).toBeGreaterThan(15)
    expect(sample.skipped).toBe(0)
    expect(sample.aircraft.some(a => a.typeCode === 'B77W')).toBe(true)
  })
})
