/**
 * SERVICE — Open-Meteo forecast client for Brussels Airport (no API key).
 * Current wind and the next three local days, speeds in knots. Imported only by views.
 */
import { EBBR, type LatLon } from '@/domain/geo'
import { runwayHint } from '@/domain/runway'
import {
  skyFromCode,
  toKnots,
  type CurrentWind,
  type DayForecast,
  type WeatherReport,
} from '@/domain/weather'
import { fetchJson, FetchError, type FetchJsonOptions } from '@/services/http'

export const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'
export const TIMEZONE = 'Europe/Brussels'
/** Days shown after today. */
export const FORECAST_DAYS = 3

export function buildForecastUrl(at: LatLon = EBBR): string {
  const params = new URLSearchParams({
    latitude: at.lat.toFixed(4),
    longitude: at.lon.toFixed(4),
    current: 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code',
    daily:
      'weather_code,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,precipitation_sum',
    wind_speed_unit: 'kn',
    timezone: TIMEZONE,
    // Today + the three days shown: today is dropped when parsing.
    forecast_days: String(FORECAST_DAYS + 1),
  })
  return `${OPEN_METEO_URL}?${params}`
}

type Json = Record<string, unknown>
const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null
const direction = (value: unknown): number | null => {
  const n = num(value)
  return n === null ? null : ((n % 360) + 360) % 360
}
const unitOf = (units: unknown, key: string): string | undefined =>
  isObject(units) && typeof units[key] === 'string' ? (units[key] as string) : undefined

function parseCurrent(payload: Json): CurrentWind | null {
  const current = payload.current
  if (!isObject(current) || typeof current.time !== 'string') return null
  const units = payload.current_units
  const directionDeg = direction(current.wind_direction_10m)
  const speedKt = toKnots(current.wind_speed_10m, unitOf(units, 'wind_speed_10m'))
  const gustKt = toKnots(current.wind_gusts_10m, unitOf(units, 'wind_gusts_10m'))
  if (directionDeg === null && speedKt === null && gustKt === null) return null
  return {
    time: current.time,
    directionDeg,
    speedKt,
    gustKt,
    sky: skyFromCode(current.weather_code),
    runway: runwayHint(directionDeg, speedKt),
  }
}

/** Local "today": the date part of the current time, else of the first daily entry. */
function todayOf(payload: Json, dates: string[]): string | null {
  if (isObject(payload.current) && typeof payload.current.time === 'string') {
    return payload.current.time.slice(0, 10)
  }
  return dates[0] ?? null
}

function parseDays(payload: Json): DayForecast[] {
  const daily = payload.daily
  if (!isObject(daily) || !Array.isArray(daily.time)) return []
  const units = payload.daily_units
  const dates = daily.time.filter((d): d is string => typeof d === 'string')
  const today = todayOf(payload, dates)
  const column = (key: string): unknown[] => (Array.isArray(daily[key]) ? daily[key] : [])
  const days: DayForecast[] = []
  daily.time.forEach((date, i) => {
    if (typeof date !== 'string' || (today !== null && date <= today)) return
    const dominantDirectionDeg = direction(column('wind_direction_10m_dominant')[i])
    const maxSpeedKt = toKnots(column('wind_speed_10m_max')[i], unitOf(units, 'wind_speed_10m_max'))
    days.push({
      date,
      dominantDirectionDeg,
      maxSpeedKt,
      maxGustKt: toKnots(column('wind_gusts_10m_max')[i], unitOf(units, 'wind_gusts_10m_max')),
      sky: skyFromCode(column('weather_code')[i]),
      precipitationMm: num(column('precipitation_sum')[i]),
      runway: runwayHint(dominantDirectionDeg, maxSpeedKt),
    })
  })
  return days.slice(0, FORECAST_DAYS)
}

/**
 * Parses an Open-Meteo forecast payload. Missing or malformed parts become null / empty, never
 * an exception, so a partial payload still shows what it has. Throws only if it is not an object.
 */
export function parseForecast(payload: unknown): WeatherReport {
  if (!isObject(payload)) throw new FetchError('parse', 'Unexpected weather payload.')
  return { current: parseCurrent(payload), days: parseDays(payload) }
}

export async function fetchWeather(options: FetchJsonOptions = {}): Promise<WeatherReport> {
  return parseForecast(await fetchJson(buildForecastUrl(), { timeoutMs: 10_000, ...options }))
}
