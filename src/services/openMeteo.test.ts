/**
 * Open-Meteo client on a stubbed fetch (tests never reach the network): the URL, the
 * conversion to knots, the runway hint per day, partial and empty payloads, and failures.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EBBR, FORECAST_DAYS } from '@/domain/airport'
import { buildWeatherUrl, fetchWeather, parseWeather } from '@/services/openMeteo'

const answer = (body: unknown, status = 200) =>
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
      ),
  )

afterEach(() => {
  vi.unstubAllGlobals()
})

const hours = (date: string, dir: number, ms: number) =>
  Array.from({ length: 24 }, (_, h) => ({
    time: `${date}T${String(h).padStart(2, '0')}:00`,
    dir,
    ms,
  }))

function payload() {
  const all = [
    ...hours('2026-12-17', 240, 5),
    ...hours('2026-12-18', 245, 8),
    ...hours('2026-12-19', 65, 6),
    ...hours('2026-12-20', 15, 4),
  ]
  return {
    current: {
      time: '2026-12-17T14:15',
      wind_speed_10m: 5,
      wind_direction_10m: 240,
      wind_gusts_10m: 9,
      weather_code: 3,
    },
    hourly: {
      time: all.map((h) => h.time),
      wind_speed_10m: all.map((h) => h.ms),
      wind_direction_10m: all.map((h) => h.dir),
    },
    daily: {
      time: ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
      weather_code: [3, 61, 0, 45],
      wind_gusts_10m_max: [10, 14, 9, 7],
      precipitation_sum: [0, 4.2, 0, 0.1],
    },
  }
}

describe('buildWeatherUrl', () => {
  it('asks for EBBR, in m/s, in airport time, today plus the forecast days', () => {
    const url = new URL(buildWeatherUrl())
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(url.searchParams.get('latitude')).toBe(String(EBBR.lat))
    expect(url.searchParams.get('longitude')).toBe(String(EBBR.lon))
    expect(url.searchParams.get('wind_speed_unit')).toBe('ms')
    expect(url.searchParams.get('timezone')).toBe('Europe/Brussels')
    expect(url.searchParams.get('forecast_days')).toBe(String(FORECAST_DAYS + 1))
    expect(url.searchParams.get('current')).toContain('wind_gusts_10m')
    expect(url.searchParams.get('daily')).toContain('precipitation_sum')
  })
})

describe('parseWeather', () => {
  it('converts the current wind to knots, with sky and runway hint', () => {
    const { now } = parseWeather(payload())
    expect(now).toMatchObject({
      time: '2026-12-17T14:15',
      directionDeg: 240,
      sky: { kind: 'overcast' },
    })
    expect(now!.speedKt).toBeCloseTo(9.72, 2)
    expect(now!.gustKt).toBeCloseTo(17.49, 2)
    expect(now!.hint.runway).toBe('25')
  })

  it('gives the next three local days, today left out, each with its hint', () => {
    const { days } = parseWeather(payload())
    expect(days.map((d) => d.date)).toEqual(['2026-12-18', '2026-12-19', '2026-12-20'])
    expect(days.map((d) => d.hint.runway)).toEqual(['25', '07', '01'])
    expect(days[0]).toMatchObject({ precipitationMm: 4.2, sky: { kind: 'rain' } })
    expect(days[0]!.speedKt).toBeCloseTo(15.55, 2)
    expect(days[0]!.gustKt).toBeCloseTo(27.21, 2)
    expect(days[2]!.sky?.kind).toBe('fog')
  })

  it('keeps what it can from a partial payload', () => {
    const data = payload()
    delete (data as Partial<typeof data>).current
    data.daily.wind_gusts_10m_max = [10, null as unknown as number]
    data.daily.weather_code = []
    const { now, days } = parseWeather(data)
    expect(now).toBeNull()
    expect(days).toHaveLength(3)
    expect(days[0]).toMatchObject({ gustKt: null, sky: null })
    expect(days[1]!.gustKt).toBeNull()
  })

  it('drops a day without hourly wind, and a current block without speed', () => {
    const data = payload()
    data.hourly.wind_speed_10m = data.hourly.wind_speed_10m.map((v, i) =>
      i >= 48 && i < 72 ? null : v,
    ) as number[]
    ;(data.current as Record<string, unknown>).wind_speed_10m = 'n/a'
    const { now, days } = parseWeather(data)
    expect(now).toBeNull()
    expect(days.map((d) => d.date)).toEqual(['2026-12-18', '2026-12-20'])
  })

  it('reads an empty object as nothing to show', () => {
    expect(parseWeather({})).toEqual({ now: null, days: [] })
  })

  it('refuses what is not an object', () => {
    expect(() => parseWeather([])).toThrow()
    expect(() => parseWeather(null)).toThrow()
  })
})

describe('fetchWeather', () => {
  it('returns the parsed weather', async () => {
    answer(payload())
    const weather = await fetchWeather()
    expect(weather.days).toHaveLength(3)
    expect(vi.mocked(fetch).mock.calls[0]![0]).toBe(buildWeatherUrl())
  })

  it('reports a server error with its status', async () => {
    answer({ reason: 'down' }, 503)
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'http', status: 503 })
  })

  it('reports malformed JSON as invalid', async () => {
    answer('{"current": ')
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchWeather()).rejects.toMatchObject({ kind: 'network' })
  })

  it('times out when the server does not answer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) =>
            init.signal!.addEventListener('abort', () =>
              reject(new DOMException('aborted', 'AbortError')),
            ),
          ),
      ),
    )
    await expect(fetchWeather({ timeoutMs: 20 })).rejects.toMatchObject({ kind: 'timeout' })
  })
})
