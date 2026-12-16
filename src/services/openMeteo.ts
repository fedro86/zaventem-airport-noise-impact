/**
 * SERVICE — Open-Meteo forecast client for Brussels Airport (EBBR). No API key.
 * Docs: https://open-meteo.com/en/docs
 *
 * Asks for the current wind and the daily forecast in knots, in local time (Europe/Brussels),
 * then reads the units the answer declares and converts to knots anyway, so a change of unit
 * on the server side cannot pass unnoticed. Partial answers are kept: a missing current block
 * gives `current: null`, missing daily values become null, and the forecast keeps only the
 * next three local days, today excluded. Tested in openMeteo.test.ts.
 */
import { nextDays, toKnots } from '@/domain/weather'
import { fetchJson } from '@/services/http'

const BASE_URL = 'https://api.open-meteo.com/v1/forecast'

/** Brussels Airport reference point. */
export const EBBR = { lat: 50.9014, lon: 4.4844 }
export const TIMEZONE = 'Europe/Brussels'

export interface CurrentWind {
  /** Local observation time, `YYYY-MM-DDTHH:mm`. */
  time: string
  /** Where the wind comes from, degrees. */
  directionDeg: number
  speedKt: number
  gustKt: number | null
  weatherCode: number | null
}

export interface DayForecast {
  /** Local date, `YYYY-MM-DD`. */
  date: string
  /** Dominant direction the wind comes from, degrees. */
  directionDeg: number | null
  /** Strongest sustained wind of the day. */
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
  precipitationMm: number | null
}

export interface Weather {
  current: CurrentWind | null
  /** The next three local days, today excluded; fewer when the answer is short. */
  days: DayForecast[]
}

const CURRENT = ['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'weather_code']
const DAILY = [
  'weather_code',
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
  'wind_direction_10m_dominant',
  'precipitation_sum',
]

/** The forecast URL: current wind and five days (today and a margin), knots, local time. */
export function buildForecastUrl(at: { lat: number; lon: number } = EBBR): string {
  const params = new URLSearchParams({
    latitude: String(at.lat),
    longitude: String(at.lon),
    current: CURRENT.join(','),
    daily: DAILY.join(','),
    wind_speed_unit: 'kn',
    timezone: TIMEZONE,
    forecast_days: '5',
  })
  return `${BASE_URL}?${params}`
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/** A speed in the declared unit, in knots; throws on a unit we cannot convert. */
function speed(value: unknown, units: unknown, key: string): number | null {
  const n = num(value)
  if (n === null) return null
  const unit = isObject(units) && typeof units[key] === 'string' ? units[key] : 'kn'
  const knots = toKnots(n, unit)
  if (knots === null) throw new Error(`unknown wind speed unit "${unit}"`)
  return knots
}

function parseCurrent(data: Record<string, unknown>): CurrentWind | null {
  const current = data.current
  if (!isObject(current) || typeof current.time !== 'string') return null
  const units = data.current_units
  const directionDeg = num(current.wind_direction_10m)
  const speedKt = speed(current.wind_speed_10m, units, 'wind_speed_10m')
  if (directionDeg === null || speedKt === null) return null
  return {
    time: current.time,
    directionDeg,
    speedKt,
    gustKt: speed(current.wind_gusts_10m, units, 'wind_gusts_10m'),
    weatherCode: num(current.weather_code),
  }
}

function parseDaily(data: Record<string, unknown>): DayForecast[] {
  const daily = data.daily
  if (!isObject(daily) || !Array.isArray(daily.time)) return []
  const units = data.daily_units
  const column = (key: string) => (Array.isArray(daily[key]) ? (daily[key] as unknown[]) : [])
  return daily.time.flatMap((date, i) => {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return []
    return [
      {
        date,
        directionDeg: num(column('wind_direction_10m_dominant')[i]),
        speedKt: speed(column('wind_speed_10m_max')[i], units, 'wind_speed_10m_max'),
        gustKt: speed(column('wind_gusts_10m_max')[i], units, 'wind_gusts_10m_max'),
        weatherCode: num(column('weather_code')[i]),
        precipitationMm: num(column('precipitation_sum')[i]),
      },
    ]
  })
}

/** Checks the payload and keeps what is usable. Throws only when it is not an object at all. */
export function parseForecast(data: unknown): Weather {
  if (!isObject(data)) throw new Error('expected a forecast object')
  if (data.error === true) throw new Error(String(data.reason ?? 'the API reported an error'))
  const current = parseCurrent(data)
  const all = parseDaily(data)
  // Today is the local date of the observation, else the first forecast day (Open-Meteo's
  // daily series starts today in the requested time zone).
  const today = current?.time.slice(0, 10) ?? all[0]?.date
  return { current, days: today ? nextDays(all, today) : [] }
}

/** Whether a forecast has nothing to show. */
export function isEmptyWeather(weather: Weather): boolean {
  return weather.current === null && weather.days.length === 0
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchWeather(
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<Weather> {
  return fetchJson(buildForecastUrl(), parseForecast, options)
}
