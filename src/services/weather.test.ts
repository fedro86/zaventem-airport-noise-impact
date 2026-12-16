/**
 * Tests for the Open-Meteo client on a stubbed fetch: tests never reach the network.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EBBR } from '@/domain/airport'
import { FORECAST_DAYS } from '@/domain/weather'
import { OPEN_METEO_URL, fetchWeather, forecastUrl, parseWeather } from '@/services/weather'

/** An answer as Open-Meteo gives it (speeds in knots, as asked). */
const full = {
  timezone: 'Europe/Brussels',
  current_units: { time: 'iso8601', wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-16T23:45',
    wind_speed_10m: 12.8,
    wind_direction_10m: 193,
    wind_gusts_10m: 22.2,
    weather_code: 3,
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn' },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
    weather_code: [51, 53, 51, 55],
    wind_speed_10m_max: [13.2, 13.6, 13.6, 15.5],
    wind_gusts_10m_max: [22.7, 23.5, 23.3, 30.5],
    wind_direction_10m_dominant: [200, 195, 184, 178],
    precipitation_sum: [0.1, 2.9, 0.1, 2.98],
  },
}

const answer = (body: unknown, status = 200) => {
  const fetch = vi
    .fn()
    .mockResolvedValue(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
    )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('forecastUrl', () => {
  it('asks for EBBR, in knots, local days, today plus the forecast days', () => {
    const url = new URL(forecastUrl())
    expect(`${url.origin}${url.pathname}`).toBe(OPEN_METEO_URL)
    const params = Object.fromEntries(url.searchParams)
    expect(params).toMatchObject({
      latitude: String(EBBR.lat),
      longitude: String(EBBR.lon),
      wind_speed_unit: 'kn',
      timezone: 'Europe/Brussels',
      forecast_days: String(FORECAST_DAYS + 1),
    })
    expect(params.current!.split(',')).toEqual(
      expect.arrayContaining(['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m']),
    )
    expect(params.daily!.split(',')).toEqual(
      expect.arrayContaining(['wind_direction_10m_dominant', 'precipitation_sum']),
    )
  })
})

describe('parseWeather', () => {
  it('reads the current wind and every day', () => {
    const weather = parseWeather(full)
    expect(weather.current).toEqual({
      time: '2026-12-16T23:45',
      directionDeg: 193,
      speedKt: 12.8,
      gustKt: 22.2,
      weatherCode: 3,
    })
    expect(weather.days).toHaveLength(4)
    expect(weather.days[1]).toEqual({
      date: '2026-12-17',
      directionDeg: 195,
      speedKt: 13.6,
      gustKt: 23.5,
      weatherCode: 53,
      precipitationMm: 2.9,
    })
  })

  it('converts km/h and m/s to knots', () => {
    const weather = parseWeather({
      ...full,
      current_units: { wind_speed_10m: 'km/h', wind_gusts_10m: 'm/s' },
      current: { ...full.current, wind_speed_10m: 18.52, wind_gusts_10m: 10 },
      daily_units: { wind_speed_10m_max: 'km/h', wind_gusts_10m_max: 'km/h' },
    })
    expect(weather.current!.speedKt).toBeCloseTo(10)
    expect(weather.current!.gustKt).toBeCloseTo(19.44, 2)
    expect(weather.days[0]!.speedKt).toBeCloseTo(13.2 / 1.852)
  })

  it('refuses a speed unit it cannot convert', () => {
    expect(() =>
      parseWeather({ ...full, current_units: { wind_speed_10m: 'furlongs/fortnight' } }),
    ).toThrow(/unit/)
  })

  it('keeps what a partial answer has', () => {
    const weather = parseWeather({
      current: { time: '2026-12-16T23:45', wind_direction_10m: 193 },
      daily: { time: ['2026-12-17', 'garbage', '2026-12-18'], wind_speed_10m_max: [10, 'x'] },
    })
    expect(weather.current).toBeNull()
    expect(weather.days).toEqual([
      expect.objectContaining({ date: '2026-12-17', speedKt: 10, gustKt: null }),
      expect.objectContaining({ date: '2026-12-18', speedKt: null, directionDeg: null }),
    ])
  })

  it('reads an empty answer as nothing to show, and refuses one that is not an object', () => {
    expect(parseWeather({})).toEqual({ current: null, days: [] })
    expect(() => parseWeather([])).toThrow()
    expect(() => parseWeather('ok')).toThrow()
  })
})

describe('fetchWeather', () => {
  it('returns the parsed weather', async () => {
    const fetch = answer(full)
    await expect(fetchWeather()).resolves.toMatchObject({ current: { speedKt: 12.8 } })
    expect(String(fetch.mock.calls[0]![0])).toBe(forecastUrl())
  })

  it('reports a non-OK answer with its status', async () => {
    answer({ error: true, reason: 'Cannot initialize WeatherVariable' }, 400)
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'http', status: 400 })
    answer('', 502)
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'http', status: 502 })
  })

  it('reports malformed JSON as invalid', async () => {
    answer('<html>busy</html>')
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'network' })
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
    const pending = expect(fetchWeather()).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(10_001)
    await pending
  })
})
