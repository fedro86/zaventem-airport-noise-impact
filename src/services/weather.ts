/**
 * SERVICE — client for Open-Meteo's forecast API (https://open-meteo.com/en/docs), no key:
 * the current wind at EBBR and the daily forecast. Imported only by views.
 * Speeds are asked for in knots, and converted to knots from whatever unit the answer names.
 * Tested in weather.test.ts on a stubbed fetch.
 */
import { AIRPORT_TIME_ZONE, EBBR, type LatLon } from '@/domain/airport'
import { speedUnit, toKnots } from '@/domain/units'
import { FORECAST_DAYS } from '@/domain/weather'
import { fetchJson } from '@/services/http'

export const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'

export interface CurrentWind {
  /** Local observation time, `YYYY-MM-DDTHH:mm` (airport time zone). */
  time: string
  /** Where the wind comes from, degrees. */
  directionDeg: number
  speedKt: number
  gustKt: number | null
  weatherCode: number | null
}

export interface DayForecast {
  /** Local date `YYYY-MM-DD`. */
  date: string
  /** Dominant direction the wind comes from. */
  directionDeg: number | null
  /** Strongest mean wind of the day. */
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
  precipitationMm: number | null
}

export interface Weather {
  /** Null when the answer has no usable current wind. */
  current: CurrentWind | null
  /** Every day of the answer, today included (the view picks the next ones). */
  days: DayForecast[]
}

/** The forecast URL: today plus the forecast days, local dates, speeds in knots. */
export function forecastUrl(at: LatLon = EBBR): string {
  const url = new URL(OPEN_METEO_URL)
  url.searchParams.set('latitude', String(at.lat))
  url.searchParams.set('longitude', String(at.lon))
  url.searchParams.set('current', 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code')
  url.searchParams.set(
    'daily',
    'weather_code,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,precipitation_sum',
  )
  url.searchParams.set('wind_speed_unit', 'kn')
  url.searchParams.set('timezone', AIRPORT_TIME_ZONE)
  url.searchParams.set('forecast_days', String(FORECAST_DAYS + 1))
  return url.toString()
}

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** A converter to knots for the unit named under `key`; knots when the answer names none. */
function knotsFor(units: unknown, key: string): (v: number | null) => number | null {
  const named = isObject(units) ? units[key] : undefined
  if (named === undefined) return (v) => v
  const unit = typeof named === 'string' ? speedUnit(named) : undefined
  if (!unit) throw new Error(`unknown speed unit for ${key}: ${String(named)}`)
  return (v) => (v === null ? null : toKnots(v, unit))
}

function parseCurrent(current: unknown, units: unknown): CurrentWind | null {
  if (!isObject(current)) return null
  const speed = knotsFor(units, 'wind_speed_10m')(num(current.wind_speed_10m))
  const gust = knotsFor(units, 'wind_gusts_10m')(num(current.wind_gusts_10m))
  const directionDeg = num(current.wind_direction_10m)
  if (typeof current.time !== 'string' || speed === null || directionDeg === null) return null
  return {
    time: current.time,
    directionDeg,
    speedKt: speed,
    gustKt: gust,
    weatherCode: num(current.weather_code),
  }
}

function parseDays(daily: unknown, units: unknown): DayForecast[] {
  if (!isObject(daily) || !Array.isArray(daily.time)) return []
  const column = (key: string) => (Array.isArray(daily[key]) ? (daily[key] as unknown[]) : [])
  const speed = knotsFor(units, 'wind_speed_10m_max')
  const gust = knotsFor(units, 'wind_gusts_10m_max')
  return daily.time.flatMap((date, i): DayForecast[] =>
    typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? [
          {
            date,
            directionDeg: num(column('wind_direction_10m_dominant')[i]),
            speedKt: speed(num(column('wind_speed_10m_max')[i])),
            gustKt: gust(num(column('wind_gusts_10m_max')[i])),
            weatherCode: num(column('weather_code')[i]),
            precipitationMm: num(column('precipitation_sum')[i]),
          },
        ]
      : [],
  )
}

/**
 * Parses a forecast answer. Missing or partial blocks become `current: null` or fewer days
 * (the panels show them empty); a value that is not a number becomes null. Throws on an
 * answer that is not an object, or on a speed unit it cannot convert.
 */
export function parseWeather(data: unknown): Weather {
  if (!isObject(data)) throw new Error('expected an object')
  return {
    current: parseCurrent(data.current, data.current_units),
    days: parseDays(data.daily, data.daily_units),
  }
}

export function fetchWeather(options: { signal?: AbortSignal } = {}): Promise<Weather> {
  return fetchJson(forecastUrl(), parseWeather, options)
}
