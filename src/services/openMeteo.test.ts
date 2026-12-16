/**
 * The Open-Meteo client on a stubbed fetch: tests never reach the network (AGENTS.md > Tests).
 * URL building, unit conversion, partial and empty payloads, HTTP and timeout failures.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EBBR } from '@/domain/airport'
import { buildForecastUrl, fetchWeather, parseForecast } from '@/services/openMeteo'

const answer = (body: string, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** A real answer's shape, asked in km/h (the API's default) to exercise the conversion. */
const PAYLOAD = {
  timezone: 'Europe/Brussels',
  current_units: { time: 'iso8601', wind_speed_10m: 'km/h', wind_gusts_10m: 'km/h' },
  current: {
    time: '2026-12-16T22:45',
    wind_speed_10m: 18.52,
    wind_direction_10m: 189,
    wind_gusts_10m: 37.04,
    weather_code: 3,
  },
  daily_units: { wind_speed_10m_max: 'km/h', wind_gusts_10m_max: 'km/h' },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
    weather_code: [51, 61, 3, 95],
    wind_speed_10m_max: [24.8, 27.78, 9.26, 46.3],
    wind_gusts_10m_max: [43.6, 46.3, 18.52, 74.08],
    wind_direction_10m_dominant: [200, 245, 70, 10],
    precipitation_sum: [0.1, 1.2, 0, 3.2],
  },
}

describe('buildForecastUrl', () => {
  it('asks for EBBR in knots, in Brussels time, today plus three days', () => {
    const url = new URL(buildForecastUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    const params = Object.fromEntries(url.searchParams)
    expect(params).toMatchObject({
      latitude: String(EBBR.lat),
      longitude: String(EBBR.lon),
      wind_speed_unit: 'kn',
      timezone: 'Europe/Brussels',
      forecast_days: '4',
    })
    expect(params.current!.split(',')).toEqual(
      expect.arrayContaining([
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
        'weather_code',
      ]),
    )
    expect(params.daily!.split(',')).toEqual(
      expect.arrayContaining([
        'wind_direction_10m_dominant',
        'wind_gusts_10m_max',
        'precipitation_sum',
      ]),
    )
  })
})

describe('parseForecast', () => {
  it('converts to knots and keeps the next three days, not today', () => {
    const weather = parseForecast(PAYLOAD)
    expect(weather.current).toMatchObject({
      time: '2026-12-16T22:45',
      directionDeg: 189,
      weatherCode: 3,
    })
    expect(weather.current!.speedKt).toBeCloseTo(10)
    expect(weather.current!.gustKt).toBeCloseTo(20)
    expect(weather.days.map((d) => d.date)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19'])
    expect(weather.days[0]).toMatchObject({
      directionDeg: 245,
      weatherCode: 61,
      precipitationMm: 1.2,
    })
    expect(weather.days[0]!.speedKt).toBeCloseTo(15)
    expect(weather.days[2]!.gustKt).toBeCloseTo(40)
  })

  it('takes knots as they come', () => {
    const weather = parseForecast({
      current_units: { wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
      current: { time: '2026-12-16T10:00', wind_speed_10m: 12, wind_gusts_10m: 20 },
    })
    expect(weather.current).toMatchObject({ speedKt: 12, gustKt: 20 })
  })

  it('keeps what a partial payload has and marks the rest unknown', () => {
    const weather = parseForecast({
      current: { time: '2026-12-16T10:00', wind_direction_10m: 'calm?' },
      daily: { time: ['2026-12-16', '2026-12-17'], wind_speed_10m_max: [5] },
    })
    expect(weather.current).toEqual({
      time: '2026-12-16T10:00',
      directionDeg: null,
      speedKt: null,
      gustKt: null,
      weatherCode: null,
    })
    expect(weather.days).toEqual([
      {
        date: '2026-12-17',
        directionDeg: null,
        speedKt: null,
        gustKt: null,
        weatherCode: null,
        precipitationMm: null,
      },
    ])
  })

  it('counts today from the first daily date when the current block is missing', () => {
    const { current, days } = parseForecast({
      daily: PAYLOAD.daily,
      daily_units: PAYLOAD.daily_units,
    })
    expect(current).toBeNull()
    expect(days.map((d) => d.date)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19'])
  })

  it('reads an empty object as nothing to show', () => {
    expect(parseForecast({})).toEqual({ current: null, days: [] })
  })

  it('refuses a payload of the wrong shape', () => {
    expect(() => parseForecast([])).toThrow()
    expect(() => parseForecast('forecast')).toThrow()
    expect(() => parseForecast({ daily: { time: [1, 2] } })).toThrow()
  })
})

describe('fetchWeather', () => {
  it('returns the weather', async () => {
    answer(JSON.stringify(PAYLOAD))
    await expect(fetchWeather()).resolves.toMatchObject({ current: { directionDeg: 189 } })
    expect(vi.mocked(fetch).mock.calls[0]![0]).toBe(buildForecastUrl())
  })

  it('reports a server error with its status', async () => {
    answer('{"error":true,"reason":"down"}', 503)
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'http', status: 503 })
  })

  it('reports malformed JSON as invalid', async () => {
    answer('<html>busy</html>')
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'network' })
  })

  it('times out after 10 s', async () => {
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
    const settled = expect(fetchWeather()).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(10_000)
    await settled
  })
})
