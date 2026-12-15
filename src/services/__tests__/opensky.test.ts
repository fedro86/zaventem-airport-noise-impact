import { describe, expect, it, vi } from 'vitest'
import { STUDY_BOUNDS } from '../../domain/constants'
import { ServiceFetchError } from '../fetchUtils'
import {
  buildOpenSkyUrl,
  fetchOpenSkyAircraft,
  parseOpenSkyPayload
} from '../opensky'

describe('OpenSky Network client & parser', () => {
  it('builds the states/all URL with EBBR study window and extended=1', () => {
    const url = new URL(buildOpenSkyUrl())
    expect(url.origin + url.pathname).toBe('https://opensky-network.org/api/states/all')
    expect(url.searchParams.get('lamin')).toBe(String(STUDY_BOUNDS.lamin))
    expect(url.searchParams.get('lamax')).toBe(String(STUDY_BOUNDS.lamax))
    expect(url.searchParams.get('lomin')).toBe(String(STUDY_BOUNDS.lomin))
    expect(url.searchParams.get('lomax')).toBe(String(STUDY_BOUNDS.lomax))
    expect(url.searchParams.get('extended')).toBe('1')
  })

  it('parses valid 17- and 18-element state vectors, preferring geo altitude and zeroing grounded altitude', () => {
    const payload = {
      time: 1734300000,
      states: [
        [
          '44CCC1',
          'BEL247  ',
          'Belgium',
          1734299998,
          1734299999,
          4.455,
          50.894,
          480,
          false,
          82.5,
          248.2,
          10.4,
          null,
          510,
          '1000',
          false,
          0,
          4
        ],
        [
          '48413a',
          null,
          'Netherlands',
          1734299995,
          1734299999,
          4.492,
          50.903,
          65,
          true,
          6.1,
          68,
          0,
          null,
          70,
          null,
          false,
          0
        ]
      ]
    }

    const parsed = parseOpenSkyPayload(payload)
    expect(parsed.timeSec).toBe(1734300000)
    expect(parsed.skippedCount).toBe(0)
    expect(parsed.aircraft).toHaveLength(2)

    const airborne = parsed.aircraft[0]!
    expect(airborne.icao24).toBe('44ccc1')
    expect(airborne.callsign).toBe('BEL247')
    expect(airborne.altitudeM).toBe(510)
    expect(airborne.onGround).toBe(false)
    expect(airborne.velocityMs).toBe(82.5)
    expect(airborne.headingDeg).toBe(248.2)
    expect(airborne.emitterCategory).toBe(4)

    const grounded = parsed.aircraft[1]!
    expect(grounded.callsign).toBe('48413A')
    expect(grounded.altitudeM).toBe(0)
    expect(grounded.onGround).toBe(true)
    expect(grounded.emitterCategory).toBeNull()
  })

  it('handles empty or null states and skips malformed rows without dropping valid aircraft', () => {
    expect(parseOpenSkyPayload({ time: 1734300000, states: null })).toEqual({
      timeSec: 1734300000,
      aircraft: [],
      skippedCount: 0
    })

    const partial = parseOpenSkyPayload({
      time: 1734300001,
      states: [
        'not-an-array',
        ['short'],
        ['abc123', 'BADLAT', 'Belgium', 0, 0, 4.48, 120, 500, false],
        ['abc124', 'NOLON', 'Belgium', 0, 0, null, 50.9, 500, false],
        ['abc125', 'OK123 ', 'Belgium', 0, 0, 4.48, 50.9, 450, false, 70, 250, -3, null, null, null, false, 0, 6]
      ]
    })

    expect(partial.aircraft).toHaveLength(1)
    expect(partial.aircraft[0]!.callsign).toBe('OK123')
    expect(partial.aircraft[0]!.altitudeM).toBe(450)
    expect(partial.aircraft[0]!.emitterCategory).toBe(6)
    expect(partial.skippedCount).toBe(4)
  })

  it('rejects non-object payloads or invalid states field', () => {
    expect(() => parseOpenSkyPayload(null)).toThrow(ServiceFetchError)
    expect(() => parseOpenSkyPayload([])).toThrow(ServiceFetchError)
    expect(() => parseOpenSkyPayload({ time: 1, states: 'oops' })).toThrow(ServiceFetchError)
  })

  it('surfaces HTTP non-OK errors, malformed JSON, network failures, and timeouts via mocked fetch', async () => {
    const httpFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('Too Many Requests', { status: 429, statusText: 'Too Many Requests' })
    )
    await expect(fetchOpenSkyAircraft({ fetchImpl: httpFetch })).rejects.toMatchObject({
      kind: 'http',
      status: 429
    })

    const badJsonFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('{not json', { status: 200, headers: { 'Content-Type': 'application/json' } })
    )
    await expect(fetchOpenSkyAircraft({ fetchImpl: badJsonFetch })).rejects.toMatchObject({
      kind: 'parse'
    })

    const networkFetch = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(fetchOpenSkyAircraft({ fetchImpl: networkFetch })).rejects.toMatchObject({
      kind: 'network'
    })

    const slowFetch = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const err = new Error('Aborted')
            err.name = 'AbortError'
            reject(err)
          })
        })
    )
    await expect(
      fetchOpenSkyAircraft({ fetchImpl: slowFetch, timeoutMs: 20 })
    ).rejects.toMatchObject({
      kind: 'timeout'
    })
  })
})
