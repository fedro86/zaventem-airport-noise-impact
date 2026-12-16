/**
 * SERVICE — client for the Open-Meteo forecast API (https://open-meteo.com/en/docs), no key:
 * the current wind and sky at EBBR, and the daily forecast for the next three local days.
 * Imported only by views. Speeds come back in knots (asked for, and converted from whatever
 * unit the answer declares); every field may be missing, so each is null rather than a guess.
 */
import { EBBR, EBBR_TIME_ZONE, type LatLon } from '@/domain/airport'
import {
  localDate,
  nextDayIndexes,
  toKnots,
  type CurrentWind,
  type DayForecast,
  type Weather,
} from '@/domain/weather'
import { fetchJson } from '@/services/http'

export const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'

const CURRENT = ['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'weather_code']
const DAILY = [
  'weather_code',
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
  'wind_direction_10m_dominant',
  'precipitation_sum',
]

/** The forecast URL at `at`: today plus the next three local days, speeds in knots. */
export function buildForecastUrl(at: LatLon = EBBR): string {
  const url = new URL(OPEN_METEO_URL)
  url.searchParams.set('latitude', String(at.lat))
  url.searchParams.set('longitude', String(at.lon))
  url.searchParams.set('current', CURRENT.join(','))
  url.searchParams.set('daily', DAILY.join(','))
  url.searchParams.set('wind_speed_unit', 'kn')
  url.searchParams.set('timezone', EBBR_TIME_ZONE)
  url.searchParams.set('forecast_days', '4')
  return url.toString()
}

type Json = Record<string, unknown>

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const unitOf = (units: unknown, key: string) =>
  isObject(units) && typeof units[key] === 'string' ? units[key] : 'kn'
const knots = (v: unknown, unit: string) => {
  const value = num(v)
  return value === null ? null : toKnots(value, unit)
}
const at = (list: unknown, i: number): unknown => (Array.isArray(list) ? list[i] : undefined)

function parseCurrent(current: unknown, units: unknown): CurrentWind | null {
  if (!isObject(current) || typeof current.time !== 'string') return null
  return {
    time: current.time,
    directionDeg: num(current.wind_direction_10m),
    speedKt: knots(current.wind_speed_10m, unitOf(units, 'wind_speed_10m')),
    gustKt: knots(current.wind_gusts_10m, unitOf(units, 'wind_gusts_10m')),
    weatherCode: num(current.weather_code),
  }
}

function parseDays(daily: unknown, units: unknown, today: string | null): DayForecast[] {
  if (!isObject(daily) || !Array.isArray(daily.time)) return []
  const dates = daily.time.filter((d): d is string => typeof d === 'string')
  if (dates.length !== daily.time.length) throw new Error('`daily.time` holds a non-date')
  // Without a current time, Open-Meteo's first daily date is today (in the asked time zone).
  const reference = today ?? dates[0]
  if (reference === undefined) return []
  return nextDayIndexes(dates, reference).map((i) => ({
    date: dates[i]!,
    directionDeg: num(at(daily.wind_direction_10m_dominant, i)),
    speedKt: knots(at(daily.wind_speed_10m_max, i), unitOf(units, 'wind_speed_10m_max')),
    gustKt: knots(at(daily.wind_gusts_10m_max, i), unitOf(units, 'wind_gusts_10m_max')),
    weatherCode: num(at(daily.weather_code, i)),
    precipitationMm: num(at(daily.precipitation_sum, i)),
  }))
}

/** The forecast payload; missing parts become null or no days, a wrong root fails. */
export function parseForecast(data: unknown): Weather {
  if (!isObject(data)) throw new Error('expected a forecast object')
  const current = parseCurrent(data.current, data.current_units)
  const days = parseDays(data.daily, data.daily_units, current ? localDate(current.time) : null)
  return { current, days }
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchWeather(options: { signal?: AbortSignal } = {}): Promise<Weather> {
  return fetchJson(buildForecastUrl(), parseForecast, { signal: options.signal, timeoutMs: 10_000 })
}
