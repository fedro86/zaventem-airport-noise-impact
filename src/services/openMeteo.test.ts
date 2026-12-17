/**
 * Tests for the Open-Meteo client on a stubbed fetch: tests never reach the network.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AIRPORT } from '@/domain/airport'
import { FORECAST_DAYS } from '@/domain/weather'
import { fetchWeather, parseWeather, weatherUrl } from '@/services/openMeteo'

const answer = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })))

const payload = () => ({
  current_units: { wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-17T14:15',
    wind_speed_10m: 12.4,
    wind_direction_10m: 240,
    wind_gusts_10m: 22.1,
    weather_code: 3,
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn' },
  daily: {
    time: ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
    wind_speed_10m_max: [14, 9, 18, 6],
    wind_gusts_10m_max: [25, 15, 30, 10],
    wind_direction_10m_dominant: [240, 70, 350, 200],
    weather_code: [3, 61, 80, 0],
    precipitation_sum: [0, 4.2, 9.8, 0],
  },
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('weatherUrl', () => {
  it('asks for EBBR, in knots, in local time, today plus the days shown', () => {
    const url = new URL(weatherUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(Number(url.searchParams.get('latitude'))).toBe(AIRPORT.position[0])
    expect(Number(url.searchParams.get('longitude'))).toBe(AIRPORT.position[1])
    expect(url.searchParams.get('wind_speed_unit')).toBe('kn')
    expect(url.searchParams.get('timezone')).toBe('Europe/Brussels')
    expect(url.searchParams.get('forecast_days')).toBe(String(FORECAST_DAYS + 1))
    expect(url.searchParams.get('current')).toContain('wind_direction_10m')
    expect(url.searchParams.get('daily')).toContain('wind_direction_10m_dominant')
  })
})

describe('parseWeather', () => {
  it('reads the wind now and the next three days, today left out', () => {
    const weather = parseWeather(payload())
    expect(weather.current).toEqual({
      time: '2026-12-17T14:15',
      fromDeg: 240,
      speedKt: 12.4,
      gustKt: 22.1,
      weatherCode: 3,
    })
    expect(weather.days.map((d) => d.date)).toEqual(['2026-12-18', '2026-12-19', '2026-12-20'])
    expect(weather.days[0]).toEqual({
      date: '2026-12-18',
      fromDeg: 70,
      speedKt: 9,
      gustKt: 15,
      weatherCode: 61,
      precipitationMm: 4.2,
    })
  })

  it('converts the speeds when the answer is in km/h', () => {
    const data = payload()
    data.current_units = { wind_speed_10m: 'km/h', wind_gusts_10m: 'km/h' }
    data.current.wind_speed_10m = 18.52
    data.current.wind_gusts_10m = 37.04
    data.daily_units = { wind_speed_10m_max: 'm/s', wind_gusts_10m_max: 'm/s' }
    const weather = parseWeather(data)
    expect(weather.current!.speedKt).toBeCloseTo(10)
    expect(weather.current!.gustKt).toBeCloseTo(20)
    expect(weather.days[0]!.speedKt).toBeCloseTo(17.49, 2)
  })

  it('refuses a speed unit it cannot convert', () => {
    const data = payload()
    data.current_units = { wind_speed_10m: 'bft', wind_gusts_10m: 'kn' }
    expect(() => parseWeather(data)).toThrow(/unit/)
  })

  it('keeps the days when the current wind is partial', () => {
    const data = payload() as Record<string, unknown>
    data.current = { time: '2026-12-17T14:15', wind_speed_10m: 12 }
    const weather = parseWeather(data)
    expect(weather.current).toBeNull()
    expect(weather.days).toHaveLength(3)
  })

  it('keeps the current wind with a missing gust and sky', () => {
    const data = payload() as Record<string, unknown>
    data.current = { time: '2026-12-17T14:15', wind_speed_10m: 12, wind_direction_10m: 90 }
    expect(parseWeather(data).current).toMatchObject({ gustKt: null, weatherCode: null })
  })

  it('leaves out the days whose wind is missing, from ragged columns', () => {
    const data = payload()
    data.daily.wind_speed_10m_max = [14, 9]
    data.daily.precipitation_sum = []
    const weather = parseWeather(data)
    expect(weather.days.map((d) => d.date)).toEqual(['2026-12-18'])
    expect(weather.days[0]!.precipitationMm).toBeNull()
  })

  it('gives nothing for an empty object', () => {
    expect(parseWeather({})).toEqual({ current: null, days: [] })
  })

  it('refuses what is not an object', () => {
    expect(() => parseWeather(null)).toThrow()
    expect(() => parseWeather([1, 2])).toThrow()
  })
})

describe('fetchWeather', () => {
  it('returns the parsed weather', async () => {
    answer(payload())
    await expect(fetchWeather()).resolves.toMatchObject({ current: { fromDeg: 240 } })
  })

  it('reports a server error with its status', async () => {
    answer({ error: true, reason: 'boom' }, 500)
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'http', status: 500 })
  })

  it('reports malformed JSON as invalid', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"current": ', { status: 200 })))
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports an unreachable server as a network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'network' })
  })

  it('gives up after its timeout', async () => {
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
    await expect(fetchWeather({ timeoutMs: 10 })).rejects.toMatchObject({ kind: 'timeout' })
  })
})
