import { EBBR } from './geo'
import { FetchError, fetchJson, finiteOrNull, isRecord, type FetchJsonOptions } from './http'
import { runwayHint, type RunwayHint } from './runway'

export const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'
export const TIMEZONE = 'Europe/Brussels'

const CURRENT_FIELDS = ['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'weather_code', 'cloud_cover', 'is_day'] as const
const DAILY_FIELDS = [
  'weather_code',
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
  'wind_direction_10m_dominant',
  'precipitation_sum',
  'precipitation_probability_max'
] as const

/** Open-Meteo forecast URL for EBBR: current wind plus today and the next three local days, in knots. */
export function buildForecastUrl(lat: number = EBBR.lat, lon: number = EBBR.lon): string {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current: CURRENT_FIELDS.join(','),
    daily: DAILY_FIELDS.join(','),
    wind_speed_unit: 'kn',
    precipitation_unit: 'mm',
    timezone: TIMEZONE,
    forecast_days: '4'
  })
  return `${OPEN_METEO_URL}?${params.toString()}`
}

/** Convert a speed in an Open-Meteo unit string to knots. Returns null for unknown units. */
export function toKnots(value: number | null, unit: unknown): number | null {
  if (value === null || !Number.isFinite(value)) return null
  const u = typeof unit === 'string' ? unit.trim().toLowerCase() : 'kn'
  switch (u) {
    case 'kn':
    case 'kt':
    case 'kts':
    case 'knots':
      return value
    case 'km/h':
    case 'kmh':
      return value / 1.852
    case 'm/s':
    case 'ms':
      return value * 3600 / 1852
    case 'mph':
    case 'mp/h':
      return value * 1609.344 / 1852
    default:
      return null
  }
}

/** WMO weather interpretation codes, as used by Open-Meteo. */
export function skyLabel(code: number | null): string {
  if (code === null) return 'Unknown'
  if (code === 0) return 'Clear'
  if (code === 1) return 'Mostly clear'
  if (code === 2) return 'Partly cloudy'
  if (code === 3) return 'Overcast'
  if (code === 45 || code === 48) return 'Fog'
  if (code >= 51 && code <= 57) return 'Drizzle'
  if (code >= 61 && code <= 67) return 'Rain'
  if (code >= 71 && code <= 77) return 'Snow'
  if (code >= 80 && code <= 82) return 'Showers'
  if (code === 85 || code === 86) return 'Snow showers'
  if (code >= 95) return 'Thunderstorm'
  return 'Unknown'
}

export function skyIcon(code: number | null, isDay = true): string {
  if (code === null) return 'i-lucide-circle-help'
  if (code === 0 || code === 1) return isDay ? 'i-lucide-sun' : 'i-lucide-moon'
  if (code === 2) return isDay ? 'i-lucide-cloud-sun' : 'i-lucide-cloud-moon'
  if (code === 3) return 'i-lucide-cloud'
  if (code === 45 || code === 48) return 'i-lucide-cloud-fog'
  if (code >= 51 && code <= 57) return 'i-lucide-cloud-drizzle'
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'i-lucide-cloud-rain'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'i-lucide-cloud-snow'
  if (code >= 95) return 'i-lucide-cloud-lightning'
  return 'i-lucide-circle-help'
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']

export function compassPoint(deg: number | null): string {
  if (deg === null || !Number.isFinite(deg)) return '—'
  const normalised = ((deg % 360) + 360) % 360
  return COMPASS[Math.round(normalised / 22.5) % 16]!
}

export interface CurrentWind {
  /** Local observation time as given by Open-Meteo (ISO, no offset, Europe/Brussels). */
  time: string | null
  directionDeg: number | null
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
  sky: string
  isDay: boolean
  runway: RunwayHint | null
}

export interface DayForecast {
  date: string
  directionDeg: number | null
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
  sky: string
  precipitationMm: number | null
  precipitationProbability: number | null
  runway: RunwayHint | null
}

export interface WeatherReport {
  current: CurrentWind | null
  days: DayForecast[]
  /** Human-readable notes about missing pieces of the payload. */
  warnings: string[]
}

function arrayAt(record: Record<string, unknown>, key: string, index: number): unknown {
  const list = record[key]
  return Array.isArray(list) ? list[index] : undefined
}

function speedField(record: Record<string, unknown>, units: Record<string, unknown>, key: string): number | null {
  return toKnots(finiteOrNull(record[key]), units[key])
}

function localDate(isoLocal: string | null): string | null {
  return isoLocal && /^\d{4}-\d{2}-\d{2}/.test(isoLocal) ? isoLocal.slice(0, 10) : null
}

/** Today's date in Brussels (YYYY-MM-DD), used when the payload has no current time. */
export function brusselsToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

function parseCurrent(payload: Record<string, unknown>, warnings: string[]): CurrentWind | null {
  const current = payload.current
  if (!isRecord(current)) {
    warnings.push('Current conditions are missing from the forecast.')
    return null
  }
  const units = isRecord(payload.current_units) ? payload.current_units : {}
  const directionDeg = finiteOrNull(current.wind_direction_10m)
  const speedKt = speedField(current, units, 'wind_speed_10m')
  const gustKt = speedField(current, units, 'wind_gusts_10m')
  const weatherCode = finiteOrNull(current.weather_code)
  if (directionDeg === null && speedKt === null && gustKt === null && weatherCode === null) {
    warnings.push('Current conditions are empty.')
    return null
  }
  if (speedKt === null) warnings.push('Current wind speed is missing.')
  return {
    time: typeof current.time === 'string' ? current.time : null,
    directionDeg,
    speedKt,
    gustKt,
    weatherCode,
    sky: skyLabel(weatherCode),
    isDay: current.is_day !== 0,
    runway: runwayHint(directionDeg, speedKt)
  }
}

function parseDays(payload: Record<string, unknown>, today: string, warnings: string[]): DayForecast[] {
  const daily = payload.daily
  if (!isRecord(daily) || !Array.isArray(daily.time)) {
    warnings.push('The daily forecast is missing.')
    return []
  }
  const units = isRecord(payload.daily_units) ? payload.daily_units : {}
  const days: DayForecast[] = []
  daily.time.forEach((date, i) => {
    if (typeof date !== 'string' || date <= today) return
    const directionDeg = finiteOrNull(arrayAt(daily, 'wind_direction_10m_dominant', i))
    const speedKt = toKnots(finiteOrNull(arrayAt(daily, 'wind_speed_10m_max', i)), units.wind_speed_10m_max)
    const gustKt = toKnots(finiteOrNull(arrayAt(daily, 'wind_gusts_10m_max', i)), units.wind_gusts_10m_max)
    const weatherCode = finiteOrNull(arrayAt(daily, 'weather_code', i))
    days.push({
      date,
      directionDeg,
      speedKt,
      gustKt,
      weatherCode,
      sky: skyLabel(weatherCode),
      precipitationMm: finiteOrNull(arrayAt(daily, 'precipitation_sum', i)),
      precipitationProbability: finiteOrNull(arrayAt(daily, 'precipitation_probability_max', i)),
      runway: runwayHint(directionDeg, speedKt)
    })
  })
  const next = days.slice(0, 3)
  if (next.length < 3) warnings.push(`Only ${next.length} of the next 3 days are in the forecast.`)
  return next
}

/**
 * Parse an Open-Meteo forecast. Partial payloads are accepted: whatever is
 * missing is reported in `warnings`. A payload with nothing usable throws.
 */
export function parseForecast(payload: unknown, now: Date = new Date()): WeatherReport {
  if (!isRecord(payload)) throw new FetchError('parse', 'Forecast payload is not an object')
  if (payload.error === true) {
    throw new FetchError('http', `Open-Meteo error: ${typeof payload.reason === 'string' ? payload.reason : 'unknown reason'}`)
  }
  const warnings: string[] = []
  const current = parseCurrent(payload, warnings)
  const today = localDate(current?.time ?? null) ?? brusselsToday(now)
  const days = parseDays(payload, today, warnings)
  if (!current && days.length === 0) {
    throw new FetchError('empty', 'The forecast contained no usable wind data')
  }
  return { current, days, warnings }
}

export async function fetchForecast(options: FetchJsonOptions & { now?: Date } = {}): Promise<WeatherReport> {
  const payload = await fetchJson(buildForecastUrl(), { timeoutMs: 10_000, ...options })
  return parseForecast(payload, options.now)
}
