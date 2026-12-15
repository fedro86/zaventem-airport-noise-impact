import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildForecastUrl, fetchWeather, parseForecast } from '@/services/openMeteo'
import { jsonResponse, openMeteoPayload } from '@/__tests__/fixtures/payloads'

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

afterEach(() => {
  vi.useRealTimers()
})

describe('buildForecastUrl', () => {
  it('asks Open-Meteo for EBBR in knots, local time, today plus three days', () => {
    const url = new URL(buildForecastUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    const p = url.searchParams
    expect(p.get('latitude')).toBe('50.9014')
    expect(p.get('longitude')).toBe('4.4844')
    expect(p.get('wind_speed_unit')).toBe('kn')
    expect(p.get('timezone')).toBe('Europe/Brussels')
    expect(p.get('forecast_days')).toBe('4')
    expect(p.get('current')?.split(',')).toEqual([
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'weather_code',
    ])
    expect(p.get('daily')).toContain('wind_direction_10m_dominant')
    expect(p.get('daily')).toContain('precipitation_sum')
    expect(p.has('apikey')).toBe(false)
  })
})

describe('parseForecast', () => {
  it('reads the current wind with sky and runway hint', () => {
    const { current } = parseForecast(openMeteoPayload)
    expect(current).toMatchObject({
      time: '2026-12-15T23:00',
      directionDeg: 210,
      speedKt: 11.7,
      gustKt: 22,
      sky: { label: 'Overcast' },
      runway: { runway: '25' },
    })
  })

  it('keeps the next three local days and drops today', () => {
    const { days } = parseForecast(openMeteoPayload)
    expect(days.map((d) => d.date)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18'])
    expect(days[1]).toMatchObject({
      dominantDirectionDeg: 204,
      maxSpeedKt: 13.4,
      maxGustKt: 23.1,
      precipitationMm: 4.8,
      sky: { label: 'Drizzle' },
    })
    // 70° at 10.4 kt: 10 kt tailwind on 25, so 07.
    expect(days[2]!.runway?.runway).toBe('07')
  })

  it('converts other speed units to knots', () => {
    const payload = clone(openMeteoPayload)
    payload.current_units.wind_speed_10m = 'km/h'
    payload.current.wind_speed_10m = 18.52
    payload.current_units.wind_gusts_10m = 'm/s'
    payload.current.wind_gusts_10m = 10
    payload.daily_units.wind_speed_10m_max = 'mph'
    payload.daily.wind_speed_10m_max = [0, 11.5078, 0, 0]
    const { current, days } = parseForecast(payload)
    expect(current?.speedKt).toBe(10)
    expect(current?.gustKt).toBe(19.4)
    expect(days[0]?.maxSpeedKt).toBe(10)
  })

  it('shows what a partial payload has', () => {
    const payload = clone(openMeteoPayload) as Record<string, unknown>
    delete payload.daily_units
    payload.current = { time: '2026-12-15T23:00', wind_direction_10m: 'oops', wind_gusts_10m: 18 }
    payload.daily = { time: ['2026-12-15', '2026-12-16'], wind_speed_10m_max: [5] }
    const { current, days } = parseForecast(payload)
    expect(current).toMatchObject({ directionDeg: null, speedKt: null, gustKt: 18, runway: null })
    expect(days).toEqual([
      {
        date: '2026-12-16',
        dominantDirectionDeg: null,
        maxSpeedKt: null,
        maxGustKt: null,
        sky: null,
        precipitationMm: null,
        runway: null,
      },
    ])
  })

  it('returns nothing, without throwing, for an empty object', () => {
    expect(parseForecast({})).toEqual({ current: null, days: [] })
    expect(parseForecast({ current: { time: 'x' }, daily: { time: 'x' } })).toEqual({
      current: null,
      days: [],
    })
  })

  it('throws a parse error when the payload is not an object', () => {
    expect(() => parseForecast('nope')).toThrow(/Unexpected weather payload/)
    expect(() => parseForecast(null)).toThrow()
  })
})

describe('fetchWeather', () => {
  it('fetches and parses with a mocked fetch', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(openMeteoPayload))
    const report = await fetchWeather({ fetchImpl })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(fetchImpl).toHaveBeenCalledWith(buildForecastUrl(), expect.any(Object))
    expect(report.days).toHaveLength(3)
  })

  it('reports HTTP failures', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ reason: 'bad' }, { status: 500 }))
    await expect(fetchWeather({ fetchImpl })).rejects.toMatchObject({ kind: 'http', status: 500 })
  })

  it('reports network failures', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('NetworkError when attempting to fetch resource.')
    })
    await expect(fetchWeather({ fetchImpl })).rejects.toMatchObject({
      kind: 'network',
      message: expect.stringContaining('NetworkError'),
    })
  })

  it('reports malformed JSON', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse('<html>'))
    await expect(fetchWeather({ fetchImpl })).rejects.toMatchObject({ kind: 'parse' })
  })

  it('times out after 10 s by default', async () => {
    vi.useFakeTimers()
    const fetchImpl = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError')),
          )
        }),
    )
    const assertion = expect(fetchWeather({ fetchImpl })).rejects.toMatchObject({
      kind: 'timeout',
      message: 'No answer after 10 s.',
    })
    await vi.advanceTimersByTimeAsync(9_999)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    await assertion
  })
})
