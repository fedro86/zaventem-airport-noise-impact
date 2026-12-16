import { describe, expect, it, vi } from 'vitest'
import {
  buildWeatherUrl, compassPoint, fetchWeather, localToday, parseWeather, runwayHint, skyLabel, toKnots, windComponents
} from '../lib/weather'
import { FetchError } from '../lib/http'
import { hangingFetch, jsonResponse, WEATHER_OK } from './helpers'

const NOW = new Date('2026-12-16T13:00:00Z')

describe('buildWeatherUrl', () => {
  it('asks Open-Meteo for EBBR wind in knots, local days, four days', () => {
    const url = new URL(buildWeatherUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    const q = url.searchParams
    expect(q.get('latitude')).toBe('50.9014')
    expect(q.get('longitude')).toBe('4.4844')
    expect(q.get('wind_speed_unit')).toBe('kn')
    expect(q.get('timezone')).toBe('Europe/Brussels')
    expect(q.get('forecast_days')).toBe('4')
    expect(q.get('current')!.split(',')).toEqual(expect.arrayContaining(['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'weather_code']))
    expect(q.get('daily')!.split(',')).toEqual(expect.arrayContaining(['wind_direction_10m_dominant', 'wind_gusts_10m_max', 'precipitation_sum']))
    expect(url.search).not.toMatch(/apikey/i)
  })
})

describe('toKnots', () => {
  it('converts the units Open-Meteo can return', () => {
    expect(toKnots(10, 'kn')).toBe(10)
    expect(toKnots(18.52, 'km/h')).toBeCloseTo(10)
    expect(toKnots(10, 'm/s')).toBeCloseTo(19.438, 2)
    expect(toKnots(10, 'mp/h')).toBeCloseTo(8.69, 2)
  })

  it('assumes knots when the unit is missing and rejects unknown units or values', () => {
    expect(toKnots(7, undefined)).toBe(7)
    expect(toKnots(7, 'furlongs/fortnight')).toBeNull()
    expect(toKnots(null, 'kn')).toBeNull()
    expect(toKnots('7', 'kn')).toBeNull()
  })
})

describe('runwayHint', () => {
  it('stays on 25 in light wind, whatever the direction', () => {
    expect(runwayHint(65, 2.9)!.runway).toBe('25')
    expect(runwayHint(null, 1)!.runway).toBe('25')
  })

  it('keeps 25 with a westerly wind', () => {
    expect(runwayHint(240, 12)!.runway).toBe('25')
  })

  it('keeps 25 when another runway gains at most 2 kt of headwind', () => {
    // 210° 10 kt: 19 gets ~1.5 kt more headwind than 25.
    const hint = runwayHint(210, 10)!
    expect(hint.runway).toBe('25')
  })

  it('moves to 07 with an easterly wind (tailwind on 25)', () => {
    const hint = runwayHint(65, 8)!
    expect(hint.runway).toBe('07')
    expect(hint.area).toMatch(/eastern Flemish belt/)
    expect(hint.reason).toMatch(/tailwind on 25 would be 8\.0 kt/)
  })

  it('moves to the cross runway when it gets more than 2 kt extra headwind', () => {
    expect(runwayHint(180, 10)!.runway).toBe('19')
    expect(runwayHint(345, 10)!.runway).toBe('01')
  })

  it('returns null without a speed, or without a direction above calm', () => {
    expect(runwayHint(240, null)).toBeNull()
    expect(runwayHint(null, 8)).toBeNull()
  })

  it('computes head/tail and crosswind components', () => {
    const c = windComponents(245, 10)
    expect(c.find(x => x.runway === '25')!.headwind).toBeCloseTo(10)
    expect(c.find(x => x.runway === '07')!.headwind).toBeCloseTo(-10)
    expect(c.find(x => x.runway === '25')!.crosswind).toBeCloseTo(0)
  })
})

describe('helpers', () => {
  it('labels sky codes and compass points', () => {
    expect(skyLabel(0)).toBe('Clear')
    expect(skyLabel(63)).toBe('Rain')
    expect(skyLabel(null)).toBeNull()
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(359)).toBe('N')
    expect(compassPoint(225)).toBe('SW')
  })

  it('gives the local date in Brussels', () => {
    expect(localToday(new Date('2026-12-16T23:30:00Z'))).toBe('2026-12-17')
  })
})

describe('parseWeather', () => {
  it('parses current wind and the next three days, excluding today', () => {
    const data = parseWeather(WEATHER_OK, NOW)
    expect(data.current).toMatchObject({ directionFrom: 240, speedKt: 12, gustKt: 22, sky: 'Overcast', time: '2026-12-16T14:15' })
    expect(data.current!.hint!.runway).toBe('25')
    expect(data.days.map(d => d.date)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19'])
    expect(data.days[0]).toMatchObject({ directionFrom: 60, speedKt: 14, gustKt: 25, sky: 'Rain', precipitationMm: 4.2, precipitationProbability: 80 })
    expect(data.days[0]!.hint!.runway).toBe('07')
    expect(data.days[2]!.hint!.runway).toBe('25') // calm
    expect(data.issues).toEqual([])
  })

  it('converts km/h payloads to knots', () => {
    const payload = structuredClone(WEATHER_OK) as Record<string, any>
    payload.current_units.wind_speed_10m = 'km/h'
    payload.current.wind_speed_10m = 18.52
    expect(parseWeather(payload, NOW).current!.speedKt).toBeCloseTo(10)
  })

  it('keeps the forecast when current conditions are missing', () => {
    const { current: _c, ...rest } = WEATHER_OK
    const data = parseWeather(rest, NOW)
    expect(data.current).toBeNull()
    expect(data.days).toHaveLength(3)
    expect(data.issues[0]).toMatch(/Current conditions missing/)
  })

  it('tolerates null fields and short daily arrays', () => {
    const payload = structuredClone(WEATHER_OK) as Record<string, any>
    payload.current.wind_gusts_10m = null
    payload.current.weather_code = null
    payload.daily.wind_speed_10m_max = [12]
    payload.daily.time = ['2026-12-16', '2026-12-17']
    const data = parseWeather(payload, NOW)
    expect(data.current!.gustKt).toBeNull()
    expect(data.current!.sky).toBeNull()
    expect(data.days).toHaveLength(1)
    expect(data.days[0]!.speedKt).toBeNull()
    expect(data.days[0]!.hint).toBeNull()
    expect(data.issues).toContain('Only 1 of 3 forecast days available')
  })

  it('returns empty data for an empty object', () => {
    const data = parseWeather({}, NOW)
    expect(data.current).toBeNull()
    expect(data.days).toEqual([])
    expect(data.issues).toHaveLength(2)
  })

  it('uses the clock for "today" when current time is missing', () => {
    const { current: _c, ...rest } = WEATHER_OK
    const data = parseWeather(rest, new Date('2026-12-17T12:00:00Z'))
    expect(data.days.map(d => d.date)).toEqual(['2026-12-18', '2026-12-19'])
  })

  it('rejects non-object payloads and API error objects', () => {
    expect(() => parseWeather('hello')).toThrow(FetchError)
    expect(() => parseWeather({ error: true, reason: 'Bad latitude' })).toThrow(/Bad latitude/)
  })
})

describe('fetchWeather', () => {
  it('fetches and parses', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(WEATHER_OK))
    const data = await fetchWeather({ fetchImpl, now: NOW })
    expect(data.days).toHaveLength(3)
    expect(String((fetchImpl.mock.calls[0] as unknown[])[0])).toContain('api.open-meteo.com')
  })

  it('reports non-OK responses', async () => {
    const fetchImpl = vi.fn(async () => new Response('oops', { status: 503, statusText: 'Service Unavailable' }))
    await expect(fetchWeather({ fetchImpl })).rejects.toMatchObject({ kind: 'http', status: 503, message: 'HTTP 503 Service Unavailable' })
  })

  it('reports network errors', async () => {
    const fetchImpl = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    await expect(fetchWeather({ fetchImpl })).rejects.toMatchObject({ kind: 'network' })
  })

  it('reports malformed JSON', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse('<html>nope</html>'))
    await expect(fetchWeather({ fetchImpl })).rejects.toMatchObject({ kind: 'parse' })
  })

  it('times out when the server does not answer', async () => {
    vi.useFakeTimers()
    const p = fetchWeather({ fetchImpl: hangingFetch(), timeoutMs: 1000 })
    const assertion = expect(p).rejects.toMatchObject({ kind: 'timeout' })
    await vi.advanceTimersByTimeAsync(1100)
    await assertion
  })

  it('uses the global fetch by default (mocked in tests)', async () => {
    const mock = vi.fn(async () => jsonResponse(WEATHER_OK))
    vi.stubGlobal('fetch', mock)
    await fetchWeather({ now: NOW })
    expect(mock).toHaveBeenCalledOnce()
  })
})
