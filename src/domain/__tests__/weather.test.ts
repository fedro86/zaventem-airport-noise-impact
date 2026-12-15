import { describe, expect, it, vi } from 'vitest'
import { EBBR_CENTER, EBBR_TIMEZONE } from '../constants'
import {
  buildOpenMeteoUrl,
  computeRunwayHint,
  convertSpeedToKnots,
  kmhToKnots,
  knotsToKmh,
  mphToKnots,
  msToKnots,
  parseOpenMeteoPayload
} from '../weather'
import { fetchEbbrWeather } from '../../services/openMeteo'

describe('Open-Meteo weather logic, URL building, units, and runway hint', () => {
  it('builds the Open-Meteo URL for EBBR in knots and Europe/Brussels timezone', () => {
    const url = new URL(buildOpenMeteoUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(url.searchParams.get('latitude')).toBe(String(EBBR_CENTER.lat))
    expect(url.searchParams.get('longitude')).toBe(String(EBBR_CENTER.lon))
    expect(url.searchParams.get('wind_speed_unit')).toBe('kn')
    expect(url.searchParams.get('timezone')).toBe(EBBR_TIMEZONE)
    expect(url.searchParams.get('current')).toContain('wind_speed_10m')
    expect(url.searchParams.get('current')).toContain('wind_direction_10m')
    expect(url.searchParams.get('current')).toContain('wind_gusts_10m')
    expect(url.searchParams.get('daily')).toContain('wind_direction_10m_dominant')
    expect(url.searchParams.get('daily')).toContain('precipitation_sum')
  })

  it('converts wind speed units accurately to knots', () => {
    expect(kmhToKnots(18.52)).toBeCloseTo(10, 4)
    expect(knotsToKmh(10)).toBeCloseTo(18.52, 4)
    expect(msToKnots(5.144444444)).toBeCloseTo(10, 4)
    expect(mphToKnots(11.50779448)).toBeCloseTo(10, 4)

    expect(convertSpeedToKnots(15, 'kn')).toBe(15)
    expect(convertSpeedToKnots(37.04, 'km/h')).toBeCloseTo(20, 3)
    expect(convertSpeedToKnots(10.288888888, 'm/s')).toBeCloseTo(20, 3)
    expect(convertSpeedToKnots(23.01558896, 'mp/h')).toBeCloseTo(20, 3)
  })

  it('keeps Runway 25 under 3 kt regardless of wind direction', () => {
    const calmEast = computeRunwayHint(68, 2.9)
    expect(calmEast.runway).toBe('25')
    expect(calmEast.group).toBe('25')
    expect(calmEast.isCalmFallback).toBe(true)

    const calmNorth = computeRunwayHint(15, 0)
    expect(calmNorth.runway).toBe('25')
    expect(calmNorth.isCalmFallback).toBe(true)

    const missingWind = computeRunwayHint(null, null)
    expect(missingWind.runway).toBe('25')
    expect(missingWind.isCalmFallback).toBe(true)
  })

  it('distinguishes Runway 25, Runway 07, and cross runway 01/19 according to the tailwind <= 5 kt and extra headwind <= 2 kt rule', () => {
    // Strong westerly -> Runway 25 (toward Brussels)
    const west = computeRunwayHint(250, 14)
    expect(west.runway).toBe('25')
    expect(west.group).toBe('25')
    expect(west.corridorLabel).toContain('Brussels')

    // Strong easterly -> Runway 07 (eastern Flemish belt)
    const east = computeRunwayHint(70, 12)
    expect(east.runway).toBe('07')
    expect(east.group).toBe('07')
    expect(east.corridorLabel).toContain('Flemish')

    // Strong northerly -> Cross runway 01 (01/19)
    const north = computeRunwayHint(15, 12)
    expect(north.runway).toBe('01')
    expect(north.group).toBe('01/19')

    // Strong southerly -> Cross runway 19 (01/19)
    const south = computeRunwayHint(195, 12)
    expect(south.runway).toBe('19')
    expect(south.group).toBe('01/19')

    // Boundary: SSW wind at 215° / 5 kt -> hw25 = 5*cos(33°)=4.19, hw19 = 5*cos(20°)=4.70
    // Extra headwind on 19 is 0.51 kt <= 2 kt and tailwind on 25 is 0 <= 5 kt -> stays with 25!
    const stays25 = computeRunwayHint(215, 5)
    expect(stays25.runway).toBe('25')

    // Boundary: SSW wind at 200° / 10 kt -> hw25 = 6.69 (0 tailwind!), hw19 = 9.96
    // Extra headwind on 19 is +3.27 kt (> 2 kt) -> switches to 19 even with zero tailwind on 25!
    const switchesTo19 = computeRunwayHint(200, 10)
    expect(switchesTo19.runway).toBe('19')
    expect(switchesTo19.group).toBe('01/19')
    expect(switchesTo19.extraHeadwindVs25Kt).toBeGreaterThan(2)

    // Boundary: pure crosswind to 25 (338°) at 4 kt -> hw25 = 0 (tw=0), hw01 = 4*cos(37°)=3.19 (> 2 kt extra) -> switches to 01
    const switchesTo01 = computeRunwayHint(338, 4)
    expect(switchesTo01.runway).toBe('01')
    expect(switchesTo01.group).toBe('01/19')
  })

  it('parses complete payloads, excludes today from the 3-day forecast, and normalizes non-knot units', () => {
    const raw = {
      timezone: 'Europe/Brussels',
      current_units: {
        wind_speed_10m: 'km/h',
        wind_gusts_10m: 'km/h'
      },
      current: {
        time: '2026-12-16T09:00',
        wind_speed_10m: 22.224, // 12 kt
        wind_gusts_10m: 37.04, // 20 kt
        wind_direction_10m: 250,
        weather_code: 2
      },
      daily_units: {
        wind_speed_10m_max: 'kn',
        wind_gusts_10m_max: 'kn'
      },
      daily: {
        time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
        weather_code: [2, 61, 3, 0, 80],
        wind_speed_10m_max: [14, 11, 13, 2, 16],
        wind_gusts_10m_max: [22, 19, 21, 5, 25],
        wind_direction_10m_dominant: [248, 70, 195, 70, 250],
        precipitation_sum: [0.2, 4.5, 0.0, 0.0, 2.1],
        precipitation_probability_max: [20, 85, 10, 5, 60]
      }
    }

    const parsed = parseOpenMeteoPayload(raw)
    expect(parsed.partialNotices).toHaveLength(0)
    expect(parsed.current?.speedKt).toBeCloseTo(12, 2)
    expect(parsed.current?.gustKt).toBeCloseTo(20, 2)
    expect(parsed.current?.cardinal).toBe('WSW')
    expect(parsed.current?.weather.label).toBe('Partly cloudy')
    expect(parsed.current?.runwayHint.runway).toBe('25')

    // Strictly next 3 local days excluding 2026-12-16
    expect(parsed.forecast).toHaveLength(3)
    expect(parsed.forecast.map(d => d.date)).toEqual([
      '2026-12-17',
      '2026-12-18',
      '2026-12-19'
    ])
    expect(parsed.forecast[0]!.runwayHint.runway).toBe('07')
    expect(parsed.forecast[1]!.runwayHint.runway).toBe('19')
    expect(parsed.forecast[2]!.runwayHint.runway).toBe('25') // 2 kt stays with 25
  })

  it('handles partial and empty payloads without crashing', () => {
    const empty = parseOpenMeteoPayload({})
    expect(empty.current).toBeNull()
    expect(empty.forecast).toEqual([])
    expect(empty.partialNotices.length).toBeGreaterThan(0)

    const partialOnlyCurrent = parseOpenMeteoPayload({
      current: {
        time: '2026-12-16T10:00',
        wind_speed_10m: 9,
        wind_direction_10m: 245,
        wind_gusts_10m: null,
        weather_code: null
      }
    })
    expect(partialOnlyCurrent.current).not.toBeNull()
    expect(partialOnlyCurrent.current?.gustKt).toBeNull()
    expect(partialOnlyCurrent.current?.weather.label).toBe('Unknown sky')
    expect(partialOnlyCurrent.forecast).toEqual([])
    expect(partialOnlyCurrent.partialNotices.some(n => n.includes('3-day forecast'))).toBe(true)

    const partialDailyFields = parseOpenMeteoPayload(
      {
        daily: {
          time: ['2026-12-16', '2026-12-17'],
          wind_speed_10m_max: [10, null],
          wind_direction_10m_dominant: [250, 70]
        }
      },
      { referenceTodayDate: '2026-12-16' }
    )
    expect(partialDailyFields.current).toBeNull()
    expect(partialDailyFields.forecast).toHaveLength(1)
    expect(partialDailyFields.forecast[0]!.windSpeedMaxKt).toBeNull()
    expect(partialDailyFields.forecast[0]!.runwayHint.runway).toBe('25')
    expect(partialDailyFields.partialNotices.some(n => n.includes('Only 1 of 3'))).toBe(true)
  })

  it('handles HTTP, network, malformed JSON, and timeout failures via mocked fetch', async () => {
    const httpErr = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('Service Unavailable', { status: 503, statusText: 'Service Unavailable' })
    )
    await expect(fetchEbbrWeather({ fetchImpl: httpErr })).rejects.toMatchObject({
      kind: 'http',
      status: 503
    })

    const badJson = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('not-json', { status: 200 })
    )
    await expect(fetchEbbrWeather({ fetchImpl: badJson })).rejects.toMatchObject({
      kind: 'parse'
    })

    const netErr = vi.fn<typeof fetch>().mockRejectedValue(new Error('offline'))
    await expect(fetchEbbrWeather({ fetchImpl: netErr })).rejects.toMatchObject({
      kind: 'network'
    })

    const timeoutFetch = vi.fn<typeof fetch>().mockImplementation(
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
      fetchEbbrWeather({ fetchImpl: timeoutFetch, timeoutMs: 20 })
    ).rejects.toMatchObject({
      kind: 'timeout'
    })
  })
})
