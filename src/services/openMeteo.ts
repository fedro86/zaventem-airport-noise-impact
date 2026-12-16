/**
 * SERVICE — Open-Meteo forecast for EBBR (https://open-meteo.com/en/docs), no key. Current wind
 * and the next local days, wind speeds asked in knots (and converted from whatever unit the
 * answer names, in case it differs). Imported only by views. Missing fields become null, a day
 * without a date is dropped, and a payload that isn't an object fails as `invalid`.
 */
import { AIRPORT_TIME_ZONE, EBBR } from '@/domain/airport'
import {
  FORECAST_DAYS,
  daysAfter,
  toKnots,
  type CurrentWind,
  type ForecastDay,
  type Weather,
} from '@/domain/weather'
import { fetchJson, type FetchJsonOptions } from '@/services/http'

export const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'

const CURRENT = ['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'weather_code']
const DAILY = [
  'weather_code',
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
  'wind_direction_10m_dominant',
  'precipitation_sum',
]

/** The query URL: one more day than shown, since the first one is today. */
export function weatherUrl(): string {
  const params = new URLSearchParams({
    latitude: String(EBBR.lat),
    longitude: String(EBBR.lon),
    current: CURRENT.join(','),
    daily: DAILY.join(','),
    wind_speed_unit: 'kn',
    timezone: AIRPORT_TIME_ZONE,
    forecast_days: String(FORECAST_DAYS + 1),
  })
  return `${OPEN_METEO_URL}?${params}`
}

const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/** A speed field in knots, using the unit the answer gives for it (knots if it gives none). */
function speed(value: unknown, units: Record<string, unknown> | null, field: string) {
  const raw = num(value)
  if (raw === null) return null
  const unit = units?.[field]
  return toKnots(raw, typeof unit === 'string' ? unit : 'kn')
}

function parseCurrent(data: Record<string, unknown>): CurrentWind | null {
  const current = record(data.current)
  if (!current || typeof current.time !== 'string') return null
  const units = record(data.current_units)
  const wind: CurrentWind = {
    time: current.time,
    directionDeg: num(current.wind_direction_10m),
    speedKt: speed(current.wind_speed_10m, units, 'wind_speed_10m'),
    gustKt: speed(current.wind_gusts_10m, units, 'wind_gusts_10m'),
    weatherCode: num(current.weather_code),
  }
  const known = [wind.directionDeg, wind.speedKt, wind.gustKt, wind.weatherCode]
  return known.some((value) => value !== null) ? wind : null
}

function parseDays(data: Record<string, unknown>, today: string | null): ForecastDay[] {
  const daily = record(data.daily)
  if (!daily || !Array.isArray(daily.time)) return []
  const units = record(data.daily_units)
  const column = (name: string): unknown[] =>
    Array.isArray(daily[name]) ? (daily[name] as unknown[]) : []
  const dates = daily.time.map((d) => (typeof d === 'string' ? d : ''))
  const valid = dates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
  // Without a current time, today is the first day of the answer (Open-Meteo starts there).
  const start = today ?? [...valid].sort()[0]
  if (!start) return []
  return daysAfter(dates, start).map((i) => ({
    date: dates[i]!,
    directionDeg: num(column('wind_direction_10m_dominant')[i]),
    speedKt: speed(column('wind_speed_10m_max')[i], units, 'wind_speed_10m_max'),
    gustKt: speed(column('wind_gusts_10m_max')[i], units, 'wind_gusts_10m_max'),
    weatherCode: num(column('weather_code')[i]),
    precipitationMm: num(column('precipitation_sum')[i]),
  }))
}

export function parseWeather(data: unknown): Weather {
  const root = record(data)
  if (!root) throw new Error('expected an object')
  const current = parseCurrent(root)
  const today = current ? current.time.slice(0, 10) : null
  return { current, days: parseDays(root, today) }
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchWeather(options: Pick<FetchJsonOptions, 'signal' | 'timeoutMs'> = {}) {
  return fetchJson(weatherUrl(), parseWeather, options)
}
