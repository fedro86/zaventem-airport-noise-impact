/**
 * SERVICE — Open-Meteo wind & 3-day local forecast client for Brussels Airport (EBBR / Zaventem).
 * No API key required. All speeds are normalized to knots.
 * Imported only by views/ (enforced by dependency-cruiser).
 */
import { EBBR_CENTER } from '@/domain/boundaries'
import { computeRunwayHint } from '@/domain/runwayHint'
import { normalizeDegrees, roundTo, toKnots } from '@/domain/units'
import { describeWeatherCode } from '@/domain/weatherCodes'
import type { CurrentWind, DailyForecastDay, WeatherPayload } from '@/domain/types'

export const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1/forecast'
export const EBBR_TIMEZONE = 'Europe/Brussels'
export const DEFAULT_OPEN_METEO_TIMEOUT_MS = 10_000

export interface OpenMeteoUrlOptions {
  lat?: number
  lon?: number
  timezone?: string
  forecastDays?: number
}

export interface FetchWeatherOptions extends OpenMeteoUrlOptions {
  timeoutMs?: number
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  todayLocalDate?: string
}

export class WeatherError extends Error {
  readonly kind: 'timeout' | 'http' | 'network' | 'parse' | 'empty'
  readonly status?: number

  constructor(
    message: string,
    kind: 'timeout' | 'http' | 'network' | 'parse' | 'empty',
    status?: number,
  ) {
    super(message)
    this.name = 'WeatherError'
    this.kind = kind
    this.status = status
  }
}

export function buildOpenMeteoUrl(options: OpenMeteoUrlOptions = {}): string {
  const lat = options.lat ?? EBBR_CENTER.lat
  const lon = options.lon ?? EBBR_CENTER.lon
  const timezone = options.timezone ?? EBBR_TIMEZONE
  const forecastDays = options.forecastDays ?? 4

  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    timezone,
    wind_speed_unit: 'kn',
    forecast_days: String(forecastDays),
    current: 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code',
    daily:
      'weather_code,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,precipitation_sum,precipitation_probability_max',
  })

  return `${OPEN_METEO_BASE_URL}?${params.toString()}`
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function getLocalDateBrussels(now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: EBBR_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now)
  } catch {
    return now.toISOString().slice(0, 10)
  }
}

/**
 * Parses an Open-Meteo response into CurrentWind + the next three local days (excluding today).
 * Handles partial payloads gracefully (e.g., current present without daily, or missing gust/precip).
 * All wind speeds are converted to knots according to `current_units` / `daily_units`.
 */
export function parseOpenMeteoResponse(
  payload: unknown,
  options: { todayLocalDate?: string; fetchedAt?: string } = {},
): WeatherPayload {
  const root = asRecord(payload)
  if (!root) {
    throw new WeatherError('Malformed Open-Meteo payload: expected a JSON object.', 'parse')
  }

  const currentObj = asRecord(root.current)
  const currentUnits = asRecord(root.current_units)
  const dailyObj = asRecord(root.daily)
  const dailyUnits = asRecord(root.daily_units)

  let current: CurrentWind | null = null

  if (currentObj) {
    const rawSpeed = asFiniteNumber(currentObj.wind_speed_10m)
    const rawDir = asFiniteNumber(currentObj.wind_direction_10m)
    const speedUnit = asString(currentUnits?.wind_speed_10m) ?? 'kn'
    const gustUnit = asString(currentUnits?.wind_gusts_10m) ?? speedUnit

    if (rawSpeed !== null && rawDir !== null) {
      const speedKt = roundTo(toKnots(rawSpeed, speedUnit), 1)
      const directionDeg = Math.round(normalizeDegrees(rawDir))
      const rawGust = asFiniteNumber(currentObj.wind_gusts_10m)
      const gustKt = rawGust !== null ? roundTo(toKnots(rawGust, gustUnit), 1) : null
      const weatherCode = asFiniteNumber(currentObj.weather_code)
      const observedAt = asString(currentObj.time) ?? new Date().toISOString()

      current = {
        observedAt,
        speedKt,
        directionDeg,
        gustKt,
        sky: describeWeatherCode(weatherCode),
        runwayHint: computeRunwayHint(directionDeg, speedKt),
      }
    }
  }

  const todayDate =
    options.todayLocalDate ??
    (current?.observedAt && current.observedAt.length >= 10
      ? current.observedAt.slice(0, 10)
      : getLocalDateBrussels())

  const daily: DailyForecastDay[] = []

  if (dailyObj && Array.isArray(dailyObj.time)) {
    const times = dailyObj.time
    const codes = Array.isArray(dailyObj.weather_code) ? dailyObj.weather_code : []
    const speeds = Array.isArray(dailyObj.wind_speed_10m_max) ? dailyObj.wind_speed_10m_max : []
    const gusts = Array.isArray(dailyObj.wind_gusts_10m_max) ? dailyObj.wind_gusts_10m_max : []
    const dirs = Array.isArray(dailyObj.wind_direction_10m_dominant)
      ? dailyObj.wind_direction_10m_dominant
      : []
    const precipSums = Array.isArray(dailyObj.precipitation_sum) ? dailyObj.precipitation_sum : []
    const precipProbs = Array.isArray(dailyObj.precipitation_probability_max)
      ? dailyObj.precipitation_probability_max
      : []

    const dailySpeedUnit = asString(dailyUnits?.wind_speed_10m_max) ?? 'kn'
    const dailyGustUnit = asString(dailyUnits?.wind_gusts_10m_max) ?? dailySpeedUnit

    for (let i = 0; i < times.length; i++) {
      const dateStr = asString(times[i])
      if (!dateStr) continue
      // Strictly exclude today (and any past dates): next 3 local days only
      if (dateStr <= todayDate) continue

      const rawSpeed = asFiniteNumber(speeds[i])
      const rawGust = asFiniteNumber(gusts[i])
      const rawDir = asFiniteNumber(dirs[i])
      const rawCode = asFiniteNumber(codes[i])
      const rawPrecip = asFiniteNumber(precipSums[i])
      const rawProb = asFiniteNumber(precipProbs[i])

      const windSpeedMaxKt =
        rawSpeed !== null ? roundTo(toKnots(rawSpeed, dailySpeedUnit), 1) : null
      const windGustMaxKt = rawGust !== null ? roundTo(toKnots(rawGust, dailyGustUnit), 1) : null
      const windDirectionDominantDeg = rawDir !== null ? Math.round(normalizeDegrees(rawDir)) : null

      const runwayHint =
        windSpeedMaxKt !== null && windDirectionDominantDeg !== null
          ? computeRunwayHint(windDirectionDominantDeg, windSpeedMaxKt)
          : null

      daily.push({
        date: dateStr,
        sky: describeWeatherCode(rawCode),
        windSpeedMaxKt,
        windGustMaxKt,
        windDirectionDominantDeg,
        precipitationSumMm: rawPrecip !== null ? roundTo(Math.max(0, rawPrecip), 1) : null,
        precipitationProbabilityMaxPct:
          rawProb !== null ? Math.round(Math.max(0, Math.min(100, rawProb))) : null,
        runwayHint,
      })

      if (daily.length === 3) break
    }
  }

  return {
    current,
    daily,
    fetchedAt: options.fetchedAt ?? new Date().toISOString(),
  }
}

/**
 * Fetches current wind and next-3-day forecast at EBBR from Open-Meteo (no API key).
 */
export async function fetchEbbrWeather(options: FetchWeatherOptions = {}): Promise<WeatherPayload> {
  const {
    timeoutMs = DEFAULT_OPEN_METEO_TIMEOUT_MS,
    fetchImpl = fetch,
    signal,
    todayLocalDate,
    ...urlOptions
  } = options

  const controller = new AbortController()
  let timedOut = false

  const onExternalAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) {
      throw new WeatherError('Weather request was cancelled.', 'network')
    }
    signal.addEventListener('abort', onExternalAbort, { once: true })
  }

  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    const response = await fetchImpl(buildOpenMeteoUrl(urlOptions), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new WeatherError(
        `Open-Meteo responded with HTTP ${response.status}.`,
        'http',
        response.status,
      )
    }

    let json: unknown
    try {
      json = await response.json()
    } catch {
      throw new WeatherError('Open-Meteo returned malformed JSON.', 'parse')
    }

    return parseOpenMeteoResponse(json, { todayLocalDate })
  } catch (error) {
    if (error instanceof WeatherError) throw error
    if (timedOut) {
      throw new WeatherError(`Open-Meteo request timed out after ${timeoutMs} ms.`, 'timeout')
    }
    const reason = error instanceof Error ? error.message : 'Network failure'
    throw new WeatherError(`Could not reach Open-Meteo (${reason}).`, 'network')
  } finally {
    clearTimeout(timer)
    if (signal) signal.removeEventListener('abort', onExternalAbort)
  }
}
