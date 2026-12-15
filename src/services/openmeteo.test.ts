import { describe, expect, it, vi } from 'vitest'
import { EBBR_CENTER } from '@/domain/boundaries'
import {
  WeatherError,
  buildOpenMeteoUrl,
  fetchEbbrWeather,
  parseOpenMeteoResponse,
} from '@/services/openmeteo'

const FULL_OPEN_METEO_PAYLOAD = {
  current_units: {
    wind_speed_10m: 'kn',
    wind_gusts_10m: 'kn',
  },
  current: {
    time: '2026-12-16T11:15',
    wind_speed_10m: 14.2,
    wind_direction_10m: 248,
    wind_gusts_10m: 22.8,
    weather_code: 2,
  },
  daily_units: {
    wind_speed_10m_max: 'kn',
    wind_gusts_10m_max: 'kn',
  },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
    weather_code: [2, 61, 3, 0, 80],
    wind_speed_10m_max: [15.0, 18.0, 12.0, 2.2, 11.0],
    wind_gusts_10m_max: [24.0, 29.0, 19.0, 5.0, 18.0],
    wind_direction_10m_dominant: [250, 242, 68, 70, 15],
    precipitation_sum: [0.0, 5.4, 0.3, 0.0, 3.1],
    precipitation_probability_max: [10, 80, 25, 5, 65],
  },
}

describe('openmeteo service', () => {
  it('builds the Open-Meteo URL for EBBR in knots and Europe/Brussels timezone without an API key', () => {
    const url = new URL(buildOpenMeteoUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(url.searchParams.get('latitude')).toBe(EBBR_CENTER.lat.toFixed(4))
    expect(url.searchParams.get('longitude')).toBe(EBBR_CENTER.lon.toFixed(4))
    expect(url.searchParams.get('timezone')).toBe('Europe/Brussels')
    expect(url.searchParams.get('wind_speed_unit')).toBe('kn')
    expect(url.searchParams.get('forecast_days')).toBe('4')
    expect(url.searchParams.get('current')).toContain('wind_speed_10m')
    expect(url.searchParams.get('daily')).toContain('wind_direction_10m_dominant')
    expect(url.searchParams.has('apikey')).toBe(false)
  })

  it('parses current wind, excludes today, and keeps exactly the next three local days with runway hints', () => {
    const parsed = parseOpenMeteoResponse(FULL_OPEN_METEO_PAYLOAD)
    expect(parsed.current).not.toBeNull()
    expect(parsed.current!.speedKt).toBe(14.2)
    expect(parsed.current!.gustKt).toBe(22.8)
    expect(parsed.current!.directionDeg).toBe(248)
    expect(parsed.current!.sky.label).toBe('Partly cloudy')
    expect(parsed.current!.runwayHint.runway).toBe('25')

    expect(parsed.daily).toHaveLength(3)
    expect(parsed.daily.map((d) => d.date)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19'])
    expect(parsed.daily[0]!.runwayHint?.runway).toBe('25')
    expect(parsed.daily[1]!.runwayHint?.runway).toBe('07')
    // Day 3 has 2.2 kt (< 3 kt) from 070° -> stays with Runway 25!
    expect(parsed.daily[2]!.runwayHint?.runway).toBe('25')
  })

  it('converts km/h and m/s payloads to knots when Open-Meteo reports non-knot units', () => {
    const kmhPayload = {
      current_units: { wind_speed_10m: 'km/h', wind_gusts_10m: 'km/h' },
      current: {
        time: '2026-12-16T12:00',
        wind_speed_10m: 18.52,
        wind_direction_10m: 70,
        wind_gusts_10m: 37.04,
        weather_code: 0,
      },
      daily_units: { wind_speed_10m_max: 'm/s', wind_gusts_10m_max: 'm/s' },
      daily: {
        time: ['2026-12-16', '2026-12-17'],
        weather_code: [0, 3],
        wind_speed_10m_max: [5.14444, 10.28888],
        wind_gusts_10m_max: [10.28888, 15.43332],
        wind_direction_10m_dominant: [250, 15],
        precipitation_sum: [0, 1.2],
        precipitation_probability_max: [0, 40],
      },
    }

    const parsed = parseOpenMeteoResponse(kmhPayload)
    expect(parsed.current!.speedKt).toBeCloseTo(10, 1)
    expect(parsed.current!.gustKt).toBeCloseTo(20, 1)
    expect(parsed.current!.runwayHint.runway).toBe('07')
    expect(parsed.daily[0]!.windSpeedMaxKt).toBeCloseTo(20, 1)
    expect(parsed.daily[0]!.windGustMaxKt).toBeCloseTo(30, 1)
    expect(parsed.daily[0]!.runwayHint?.runway).toBe('01')
  })

  it('tolerates empty and partial payloads without throwing', () => {
    const empty = parseOpenMeteoResponse({})
    expect(empty.current).toBeNull()
    expect(empty.daily).toEqual([])

    const currentOnly = parseOpenMeteoResponse({
      current: {
        time: '2026-12-16T12:00',
        wind_speed_10m: 8,
        wind_direction_10m: 250,
      },
    })
    expect(currentOnly.current?.gustKt).toBeNull()
    expect(currentOnly.current?.sky.label).toBe('Unknown sky')
    expect(currentOnly.daily).toEqual([])

    const dailyOnly = parseOpenMeteoResponse(
      {
        daily: {
          time: ['2026-12-16', '2026-12-17'],
          wind_speed_10m_max: [10, 14],
          wind_direction_10m_dominant: [250, 70],
        },
      },
      { todayLocalDate: '2026-12-16' },
    )
    expect(dailyOnly.current).toBeNull()
    expect(dailyOnly.daily).toHaveLength(1)
    expect(dailyOnly.daily[0]!.precipitationSumMm).toBeNull()
    expect(dailyOnly.daily[0]!.runwayHint?.runway).toBe('07')
  })

  it('throws WeatherError on HTTP errors, malformed JSON, network failures, and timeouts', async () => {
    const http503 = vi.fn(async () => new Response('Unavailable', { status: 503 }))
    await expect(fetchEbbrWeather({ fetchImpl: http503 })).rejects.toMatchObject({
      kind: 'http',
      status: 503,
    })

    const badJson = vi.fn(async () => new Response('not-json', { status: 200 }))
    await expect(fetchEbbrWeather({ fetchImpl: badJson })).rejects.toMatchObject({
      kind: 'parse',
    })

    const networkErr = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(fetchEbbrWeather({ fetchImpl: networkErr })).rejects.toMatchObject({
      kind: 'network',
    })

    const timeoutFetch = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          )
        }),
    )
    await expect(
      fetchEbbrWeather({ fetchImpl: timeoutFetch, timeoutMs: 25 }),
    ).rejects.toMatchObject({
      kind: 'timeout',
    })

    expect(() => parseOpenMeteoResponse('invalid')).toThrow(WeatherError)
  })
})
