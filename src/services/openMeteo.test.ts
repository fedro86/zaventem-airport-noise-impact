/**
 * Open-Meteo client on a stubbed fetch: tests never reach the network (AGENTS.md > Tests).
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  EBBR,
  buildForecastUrl,
  fetchWeather,
  isEmptyWeather,
  parseForecast,
} from '@/services/openMeteo'

const answer = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const payload = () => ({
  latitude: 50.9,
  longitude: 4.48,
  timezone: 'Europe/Brussels',
  current_units: { time: 'iso8601', wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-16T14:15',
    wind_speed_10m: 12.4,
    wind_direction_10m: 238,
    wind_gusts_10m: 24.1,
    weather_code: 3,
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn', precipitation_sum: 'mm' },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
    weather_code: [3, 61, 2, 0, 45],
    wind_speed_10m_max: [14, 18, 9, 6, 4],
    wind_gusts_10m_max: [26, 33, 17, 11, 8],
    wind_direction_10m_dominant: [240, 225, 80, 20, 190],
    precipitation_sum: [0.4, 6.2, 0, 0, 0.1],
  },
})

describe('buildForecastUrl', () => {
  it('asks for EBBR in knots and local time, current and daily', () => {
    const url = new URL(buildForecastUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    const params = Object.fromEntries(url.searchParams)
    expect(params).toMatchObject({
      latitude: String(EBBR.lat),
      longitude: String(EBBR.lon),
      wind_speed_unit: 'kn',
      timezone: 'Europe/Brussels',
      forecast_days: '5',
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
  it('reads the current wind and the next three days, today excluded', () => {
    const weather = parseForecast(payload())
    expect(weather.current).toEqual({
      time: '2026-12-16T14:15',
      directionDeg: 238,
      speedKt: 12.4,
      gustKt: 24.1,
      weatherCode: 3,
    })
    expect(weather.days.map((d) => d.date)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19'])
    expect(weather.days[0]).toEqual({
      date: '2026-12-17',
      directionDeg: 225,
      speedKt: 18,
      gustKt: 33,
      weatherCode: 61,
      precipitationMm: 6.2,
    })
  })

  it('converts other units to knots', () => {
    const data = payload()
    data.current_units.wind_speed_10m = 'km/h'
    data.current.wind_speed_10m = 18.52
    data.daily_units.wind_gusts_10m_max = 'm/s'
    data.daily.wind_gusts_10m_max = [10, 10, 10, 10, 10]
    const weather = parseForecast(data)
    expect(weather.current!.speedKt).toBeCloseTo(10)
    expect(weather.days[0]!.gustKt).toBeCloseTo(19.44, 2)
  })

  it('refuses a unit it cannot convert', () => {
    const data = payload()
    data.current_units.wind_speed_10m = 'beaufort'
    expect(() => parseForecast(data)).toThrow(/unit/)
  })

  it('keeps the forecast when the current block is missing or partial', () => {
    const withoutCurrent: Partial<ReturnType<typeof payload>> = payload()
    delete withoutCurrent.current
    const weather = parseForecast(withoutCurrent)
    expect(weather.current).toBeNull()
    // Today falls back to the first daily date.
    expect(weather.days.map((d) => d.date)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19'])

    const partial = payload()
    partial.current.wind_direction_10m = null as unknown as number
    expect(parseForecast(partial).current).toBeNull()
  })

  it('keeps the current wind when the daily block is missing, without a gust', () => {
    const data = payload()
    data.current.wind_gusts_10m = null as unknown as number
    const withoutDaily: Partial<typeof data> = data
    delete withoutDaily.daily
    const weather = parseForecast(withoutDaily)
    expect(weather.current!.gustKt).toBeNull()
    expect(weather.days).toEqual([])
  })

  it('turns missing or short daily columns into nulls and skips bad dates', () => {
    const data = payload()
    data.daily.precipitation_sum = [0.4]
    ;(data.daily as Record<string, unknown>).wind_gusts_10m_max = 'n/a'
    data.daily.time[2] = 'tomorrow'
    const weather = parseForecast(data)
    expect(weather.days.map((d) => d.date)).toEqual(['2026-12-17', '2026-12-19', '2026-12-20'])
    expect(weather.days[0]).toMatchObject({ precipitationMm: null, gustKt: null, speedKt: 18 })
  })

  it('gives an empty forecast for an empty object', () => {
    const weather = parseForecast({})
    expect(weather).toEqual({ current: null, days: [] })
    expect(isEmptyWeather(weather)).toBe(true)
    expect(isEmptyWeather(parseForecast(payload()))).toBe(false)
  })

  it.each([null, [], 'forecast', 42])('rejects a payload that is not an object: %j', (data) => {
    expect(() => parseForecast(data)).toThrow()
  })

  it("rejects Open-Meteo's own error answer", () => {
    expect(() => parseForecast({ error: true, reason: 'Invalid timezone' })).toThrow(
      'Invalid timezone',
    )
  })
})

describe('fetchWeather', () => {
  it('returns the parsed forecast', async () => {
    answer(payload())
    const weather = await fetchWeather()
    expect(weather.current?.speedKt).toBe(12.4)
    expect(String(vi.mocked(fetch).mock.calls[0]![0])).toContain('api.open-meteo.com')
  })

  it('reports a server error with its status', async () => {
    answer({ error: true, reason: 'down' }, 503)
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'http', status: 503 })
  })

  it('rejects malformed JSON as invalid', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"current": ')))
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'network' })
  })

  it('times out when Open-Meteo does not answer', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) =>
            init.signal!.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            ),
          ),
      ),
    )
    const pending = expect(fetchWeather({ timeoutMs: 500 })).rejects.toMatchObject({
      kind: 'timeout',
    })
    await vi.advanceTimersByTimeAsync(501)
    await pending
  })
})
