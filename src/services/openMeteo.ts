/**
 * SERVICE — Open-Meteo's forecast API (https://open-meteo.com/en/docs), no key: the wind now at
 * EBBR and the next local days. Imported only by views.
 * Speeds are asked in knots; the parser still reads the unit the answer declares and converts,
 * so a change of unit upstream cannot pass km/h off as knots. Each half is optional: a payload
 * without `current` (or with a current wind missing its direction or speed) gives `current:
 * null`, a missing or ragged `daily` gives only the complete days. A payload that is not an
 * object fails as `invalid`.
 */
import { AIRPORT } from '@/domain/airport'
import { isSpeedUnit, toKnots, type SpeedUnit } from '@/domain/units'
import {
  AIRPORT_TIME_ZONE,
  FORECAST_DAYS,
  nextDays,
  type CurrentWind,
  type DayForecast,
} from '@/domain/weather'
import { fetchJson } from '@/services/http'

export const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'

export interface WeatherAnswer {
  current: CurrentWind | null
  /** The next FORECAST_DAYS local days, today excluded (fewer if the answer lacks some). */
  days: DayForecast[]
}

const CURRENT = ['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'weather_code']
const DAILY = [
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
  'wind_direction_10m_dominant',
  'weather_code',
  'precipitation_sum',
]

export function weatherUrl(): string {
  const [latitude, longitude] = AIRPORT.position
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: CURRENT.join(','),
    daily: DAILY.join(','),
    wind_speed_unit: 'kn',
    timezone: AIRPORT_TIME_ZONE,
    // Today plus the days shown.
    forecast_days: String(FORECAST_DAYS + 1),
  })
  return `${OPEN_METEO_URL}?${params}`
}

type Json = Record<string, unknown>

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/** The speed unit an answer's `*_units` block declares for `key`; knots if it says nothing. */
function unitOf(units: unknown, key: string): SpeedUnit {
  const unit = isObject(units) ? units[key] : undefined
  if (unit === undefined) return 'kn'
  if (!isSpeedUnit(unit)) throw new Error(`unknown speed unit ${String(unit)}`)
  return unit
}

const knots = (value: unknown, unit: SpeedUnit): number | null => {
  const n = num(value)
  return n === null ? null : toKnots(n, unit)
}

function parseCurrent(current: unknown, units: unknown): CurrentWind | null {
  if (!isObject(current)) return null
  const time = current.time
  const fromDeg = num(current.wind_direction_10m)
  const speedKt = knots(current.wind_speed_10m, unitOf(units, 'wind_speed_10m'))
  if (typeof time !== 'string' || fromDeg === null || speedKt === null) return null
  return {
    time,
    fromDeg,
    speedKt,
    gustKt: knots(current.wind_gusts_10m, unitOf(units, 'wind_gusts_10m')),
    weatherCode: num(current.weather_code),
  }
}

function parseDaily(daily: unknown, units: unknown): DayForecast[] {
  if (!isObject(daily) || !Array.isArray(daily.time)) return []
  const column = (key: string): unknown[] => (Array.isArray(daily[key]) ? daily[key] : [])
  const speed = column('wind_speed_10m_max')
  const gust = column('wind_gusts_10m_max')
  const direction = column('wind_direction_10m_dominant')
  const code = column('weather_code')
  const rain = column('precipitation_sum')
  const speedUnit = unitOf(units, 'wind_speed_10m_max')
  const gustUnit = unitOf(units, 'wind_gusts_10m_max')
  return daily.time.flatMap((date, i): DayForecast[] => {
    const fromDeg = num(direction[i])
    const speedKt = knots(speed[i], speedUnit)
    // A day without its wind cannot get a runway tag: left out.
    if (typeof date !== 'string' || fromDeg === null || speedKt === null) return []
    return [
      {
        date,
        fromDeg,
        speedKt,
        gustKt: knots(gust[i], gustUnit),
        weatherCode: num(code[i]),
        precipitationMm: num(rain[i]),
      },
    ]
  })
}

/** Today's local date: the current observation's, else the first daily date. */
function todayOf(data: Json): string | null {
  const time = isObject(data.current) ? data.current.time : undefined
  if (typeof time === 'string') return time.slice(0, 10)
  const first = isObject(data.daily) && Array.isArray(data.daily.time) ? data.daily.time[0] : null
  return typeof first === 'string' ? first : null
}

export function parseWeather(data: unknown): WeatherAnswer {
  if (!isObject(data)) throw new Error('expected an object')
  const today = todayOf(data)
  const days = parseDaily(data.daily, data.daily_units)
  return {
    current: parseCurrent(data.current, data.current_units),
    days: today === null ? [] : nextDays(days, today),
  }
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchWeather(
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<WeatherAnswer> {
  return fetchJson(weatherUrl(), parseWeather, options)
}
