import { describe, expect, it, vi } from 'vitest'
import { brusselsToday, buildForecastUrl, compassPoint, fetchForecast, parseForecast, skyLabel, toKnots } from '../src/lib/weather'
import { headwindComponent, runwayHint } from '../src/lib/runway'
import { FetchError } from '../src/lib/http'
import { hangingFetch, jsonResponse, mockFetch } from './helpers'
import { forecastPayload } from './fixtures/forecast'

describe('buildForecastUrl', () => {
  it('asks Open-Meteo for EBBR current and daily wind in knots, local time', () => {
    const url = new URL(buildForecastUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(Number(url.searchParams.get('latitude'))).toBeCloseTo(50.9014, 3)
    expect(Number(url.searchParams.get('longitude'))).toBeCloseTo(4.4844, 3)
    expect(url.searchParams.get('wind_speed_unit')).toBe('kn')
    expect(url.searchParams.get('timezone')).toBe('Europe/Brussels')
    expect(url.searchParams.get('forecast_days')).toBe('4')
    expect(url.searchParams.get('current')!.split(',')).toEqual(
      expect.arrayContaining(['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'weather_code'])
    )
    expect(url.searchParams.get('daily')!.split(',')).toEqual(
      expect.arrayContaining(['wind_direction_10m_dominant', 'wind_gusts_10m_max', 'precipitation_sum'])
    )
    expect(url.search).not.toMatch(/apikey/i)
  })
})

describe('unit conversion', () => {
  it('converts every Open-Meteo speed unit to knots', () => {
    expect(toKnots(10, 'kn')).toBe(10)
    expect(toKnots(18.52, 'km/h')).toBeCloseTo(10)
    expect(toKnots(5.144, 'm/s')).toBeCloseTo(10, 2)
    expect(toKnots(11.5078, 'mph')).toBeCloseTo(10, 3)
    expect(toKnots(7, undefined)).toBe(7)
  })

  it('returns null for unknown units or missing values', () => {
    expect(toKnots(10, 'furlongs/fortnight')).toBeNull()
    expect(toKnots(null, 'kn')).toBeNull()
    expect(toKnots(Number.NaN, 'kn')).toBeNull()
  })

  it('converts the payload when Open-Meteo answers in km/h', () => {
    const payload = forecastPayload({
      current_units: { wind_speed_10m: 'km/h', wind_gusts_10m: 'km/h' },
      daily_units: { wind_speed_10m_max: 'km/h', wind_gusts_10m_max: 'km/h' }
    })
    const report = parseForecast(payload)
    expect(report.current!.speedKt).toBeCloseTo(12.3 / 1.852)
    expect(report.days[0]!.gustKt).toBeCloseTo(18 / 1.852)
  })
})

describe('labels', () => {
  it('names sky codes and compass points', () => {
    expect(skyLabel(0)).toBe('Clear')
    expect(skyLabel(63)).toBe('Rain')
    expect(skyLabel(null)).toBe('Unknown')
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(250)).toBe('WSW')
    expect(compassPoint(359)).toBe('N')
    expect(compassPoint(null)).toBe('—')
  })
})

describe('runway hint', () => {
  it('computes headwind components', () => {
    expect(headwindComponent(245, 10, 245)).toBeCloseTo(10)
    expect(headwindComponent(65, 10, 245)).toBeCloseTo(-10)
    expect(headwindComponent(155, 10, 245)).toBeCloseTo(0)
  })

  it('stays with 25 in westerly wind', () => {
    expect(runwayHint(240, 15)!.runway).toBe('25')
  })

  it('stays with 25 under 3 kt whatever the direction', () => {
    expect(runwayHint(65, 2.9)!.runway).toBe('25')
    expect(runwayHint(null, 1)!.runway).toBe('25')
  })

  it('moves to 07 in a real easterly', () => {
    const hint = runwayHint(65, 10)!
    expect(hint.runway).toBe('07')
    expect(hint.reason).toMatch(/Tailwind 10 kt/)
  })

  it('keeps 25 when another runway gains at most 2 kt of headwind', () => {
    // Wind from 170° at 3 kt: 25 has ~0.8 kt headwind, 19 ~2.7 kt (1.9 kt extra) -> stays.
    expect(runwayHint(170, 3)!.runway).toBe('25')
    // Wind from 160° at 3 kt: 19 gains ~2.2 kt over 25 -> moves.
    expect(runwayHint(160, 3)!.runway).toBe('19')
  })

  it('moves to the cross runway when it offers over 2 kt more headwind', () => {
    expect(runwayHint(195, 10)!.runway).toBe('19')
    expect(runwayHint(15, 10)!.runway).toBe('01')
  })

  it('hands over when the tailwind on 25 exceeds 5 kt', () => {
    // 6 kt from 065 -> 6 kt tailwind on 25.
    expect(runwayHint(65, 6)!.runway).toBe('07')
  })

  it('returns null without a speed', () => {
    expect(runwayHint(200, null)).toBeNull()
    expect(runwayHint(200, Number.NaN)).toBeNull()
  })
})

describe('parseForecast', () => {
  it('parses current wind and the next three days, not today', () => {
    const report = parseForecast(forecastPayload())
    expect(report.current).toMatchObject({
      time: '2026-12-15T14:00',
      directionDeg: 230,
      speedKt: 12.3,
      gustKt: 21.4,
      sky: 'Overcast',
      isDay: true
    })
    expect(report.current!.runway!.runway).toBe('25')
    expect(report.days.map(d => d.date)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18'])
    expect(report.days[0]).toMatchObject({ speedKt: 9, gustKt: 18, directionDeg: 70, sky: 'Rain', precipitationMm: 4.5, precipitationProbability: 90 })
    expect(report.days[0]!.runway!.runway).toBe('07')
    expect(report.days[1]!.runway!.runway).toBe('19')
    expect(report.days[2]!.runway!.runway).toBe('25')
    expect(report.warnings).toEqual([])
  })

  it('uses the Brussels date when there is no current block', () => {
    const report = parseForecast(forecastPayload({ current: undefined }), new Date('2026-12-15T22:30:00Z'))
    // 22:30Z is 23:30 in Brussels: still the 15th.
    expect(report.current).toBeNull()
    expect(report.days.map(d => d.date)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18'])
    expect(report.warnings.join(' ')).toMatch(/Current conditions are missing/)
    expect(brusselsToday(new Date('2026-12-15T23:30:00Z'))).toBe('2026-12-16')
  })

  it('accepts partial daily data and missing fields', () => {
    const payload = forecastPayload({
      daily: { time: ['2026-12-15', '2026-12-16'], wind_speed_10m_max: [5, null] }
    })
    const report = parseForecast(payload)
    expect(report.days).toHaveLength(1)
    expect(report.days[0]).toMatchObject({ speedKt: null, directionDeg: null, gustKt: null, sky: 'Unknown', runway: null })
    expect(report.warnings.join(' ')).toMatch(/Only 1 of the next 3 days/)
  })

  it('keeps current wind when the daily block is missing', () => {
    const report = parseForecast(forecastPayload({ daily: undefined }))
    expect(report.current).not.toBeNull()
    expect(report.days).toEqual([])
    expect(report.warnings.join(' ')).toMatch(/daily forecast is missing/)
  })

  it('throws "empty" when nothing is usable', () => {
    expect(() => parseForecast({})).toThrow(FetchError)
    try {
      parseForecast({ current: {}, daily: { time: [] } })
    } catch (e) {
      expect((e as FetchError).kind).toBe('empty')
    }
  })

  it('rejects malformed payloads and Open-Meteo error objects', () => {
    expect(() => parseForecast('nope')).toThrow(/not an object/)
    expect(() => parseForecast({ error: true, reason: 'Bad latitude' })).toThrow(/Bad latitude/)
  })
})

describe('fetchForecast', () => {
  it('fetches through the mocked fetch only', async () => {
    const fetch = mockFetch(() => jsonResponse(forecastPayload()))
    const report = await fetchForecast()
    expect(fetch).toHaveBeenCalledOnce()
    expect(String(fetch.mock.calls[0]![0])).toContain('api.open-meteo.com')
    expect(report.days).toHaveLength(3)
  })

  it('surfaces HTTP failures', async () => {
    mockFetch(() => jsonResponse({ error: true, reason: 'boom' }, 500))
    await expect(fetchForecast()).rejects.toMatchObject({ kind: 'http', status: 500 })
  })

  it('surfaces malformed JSON', async () => {
    mockFetch(() => jsonResponse('<html>oops</html>'))
    await expect(fetchForecast()).rejects.toMatchObject({ kind: 'parse' })
  })

  it('surfaces an empty payload', async () => {
    mockFetch(() => jsonResponse({}))
    await expect(fetchForecast()).rejects.toMatchObject({ kind: 'empty' })
  })

  it('times out', async () => {
    vi.useFakeTimers()
    try {
      hangingFetch()
      const pending = fetchForecast({ timeoutMs: 500 })
      const assertion = expect(pending).rejects.toMatchObject({ kind: 'timeout' })
      await vi.advanceTimersByTimeAsync(501)
      await assertion
    } finally {
      vi.useRealTimers()
    }
  })
})
