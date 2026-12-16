/**
 * Open-Meteo client on a stubbed fetch: tests never reach the network (AGENTS.md > Tests).
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EBBR } from '@/domain/airport'
import { FORECAST_DAYS } from '@/domain/weather'
import { fetchWeather, parseWeather, weatherUrl } from '@/services/openMeteo'

const answer = (body: unknown, status = 200) => {
  const stub = vi
    .fn()
    .mockResolvedValue(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
    )
  vi.stubGlobal('fetch', stub)
  return stub
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const full = {
  current_units: { time: 'iso8601', wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-17T14:15',
    wind_speed_10m: 12.4,
    wind_direction_10m: 236,
    wind_gusts_10m: 21.8,
    weather_code: 3,
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn', precipitation_sum: 'mm' },
  daily: {
    time: ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
    weather_code: [3, 61, 2, 0],
    wind_speed_10m_max: [14, 18.5, 9, 6],
    wind_gusts_10m_max: [24, 33, 17, 11],
    wind_direction_10m_dominant: [236, 250, 80, 20],
    precipitation_sum: [0.2, 6.4, 0, 0],
  },
}

describe('weatherUrl', () => {
  it('asks for EBBR, in knots, in local days, today plus the days shown', () => {
    const url = new URL(weatherUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(url.searchParams.get('latitude')).toBe(String(EBBR.lat))
    expect(url.searchParams.get('longitude')).toBe(String(EBBR.lon))
    expect(url.searchParams.get('wind_speed_unit')).toBe('kn')
    expect(url.searchParams.get('timezone')).toBe('Europe/Brussels')
    expect(url.searchParams.get('forecast_days')).toBe(String(FORECAST_DAYS + 1))
    expect(url.searchParams.get('current')).toContain('wind_direction_10m')
    expect(url.searchParams.get('daily')).toContain('wind_direction_10m_dominant')
    expect(url.searchParams.get('daily')).toContain('precipitation_sum')
  })
})

describe('parseWeather', () => {
  it('reads the current wind and the next three days, not today', () => {
    const weather = parseWeather(full)
    expect(weather.current).toEqual({
      time: '2026-12-17T14:15',
      directionDeg: 236,
      speedKt: 12.4,
      gustKt: 21.8,
      weatherCode: 3,
    })
    expect(weather.days.map((d) => d.date)).toEqual(['2026-12-18', '2026-12-19', '2026-12-20'])
    expect(weather.days[0]).toEqual({
      date: '2026-12-18',
      directionDeg: 250,
      speedKt: 18.5,
      gustKt: 33,
      weatherCode: 61,
      precipitationMm: 6.4,
    })
  })

  it('converts speeds to knots when the answer is in km/h or m/s', () => {
    const weather = parseWeather({
      ...full,
      current_units: { wind_speed_10m: 'km/h', wind_gusts_10m: 'm/s' },
      current: { ...full.current, wind_speed_10m: 18.52, wind_gusts_10m: 10 },
    })
    expect(weather.current?.speedKt).toBeCloseTo(10)
    expect(weather.current?.gustKt).toBeCloseTo(19.438, 2)
  })

  it('keeps what a partial payload has', () => {
    const weather = parseWeather({
      current: { time: '2026-12-17T14:15', wind_direction_10m: 90 },
      daily: { time: ['2026-12-17', '2026-12-18'], wind_speed_10m_max: [5, 'n/a'] },
    })
    expect(weather.current).toMatchObject({ directionDeg: 90, speedKt: null, gustKt: null })
    expect(weather.days).toEqual([
      {
        date: '2026-12-18',
        directionDeg: null,
        speedKt: null,
        gustKt: null,
        weatherCode: null,
        precipitationMm: null,
      },
    ])
  })

  it('without current, today is the first day of the answer', () => {
    const weather = parseWeather({ daily: full.daily })
    expect(weather.current).toBeNull()
    expect(weather.days.map((d) => d.date)).toEqual(['2026-12-18', '2026-12-19', '2026-12-20'])
  })

  it('reads an empty answer as nothing', () => {
    expect(parseWeather({})).toEqual({ current: null, days: [] })
    expect(parseWeather({ current: { time: '2026-12-17T14:15' } })).toEqual({
      current: null,
      days: [],
    })
  })

  it('refuses something that is not an object', () => {
    expect(() => parseWeather([])).toThrow()
    expect(() => parseWeather('x')).toThrow()
  })
})

describe('fetchWeather', () => {
  it('fetches the URL and parses the answer', async () => {
    const stub = answer(full)
    const weather = await fetchWeather()
    expect(String(stub.mock.calls[0]?.[0])).toBe(weatherUrl())
    expect(weather.days).toHaveLength(FORECAST_DAYS)
  })

  it('reports malformed JSON as invalid', async () => {
    answer('{"current": ')
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports a non-OK answer with its status', async () => {
    answer({ error: true, reason: 'bad' }, 400)
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'http', status: 400 })
  })

  it('reports an unreachable server as a network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'network' })
  })

  it('reports a server that never answers as a timeout', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_, reject) =>
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('', 'AbortError')),
            ),
          ),
      ),
    )
    const pending = fetchWeather({ timeoutMs: 3000 })
    const check = expect(pending).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(3000)
    await check
  })
})
