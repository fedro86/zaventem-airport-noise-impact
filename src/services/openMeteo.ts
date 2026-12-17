/**
 * SERVICE — Open-Meteo forecast client (https://open-meteo.com/en/docs), no API key.
 * One request gives the current wind at EBBR and the hourly and daily data of the next days;
 * the parser turns it into the app's own types, in knots, with the runway hint of each day.
 * Partial payloads are kept partial: a missing block gives `now: null` or fewer days, and the
 * panel that shows it says so. Only a payload that is not an object at all is `invalid`.
 * Imported only by views. Tested in openMeteo.test.ts on a stubbed fetch.
 */
import { AIRPORT_TIME_ZONE, EBBR, FORECAST_DAYS } from '@/domain/airport'
import { runwayHint } from '@/domain/runwayHint'
import type { CurrentWind, DayForecast, Sky, Weather } from '@/domain/traffic'
import {
  dominantWind,
  forecastDates,
  mpsToKt,
  skyFromCode,
  type WindSample,
} from '@/domain/weather'
import { fetchJson } from '@/services/http'

const BASE_URL = 'https://api.open-meteo.com/v1/forecast'

/** The forecast URL for EBBR: speeds in m/s (converted to knots here), local days. */
export function buildWeatherUrl(): string {
  const params = new URLSearchParams({
    latitude: String(EBBR.lat),
    longitude: String(EBBR.lon),
    current: 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code',
    hourly: 'wind_speed_10m,wind_direction_10m',
    daily: 'weather_code,wind_gusts_10m_max,precipitation_sum',
    wind_speed_unit: 'ms',
    timezone: AIRPORT_TIME_ZONE,
    forecast_days: String(FORECAST_DAYS + 1),
  })
  return `${BASE_URL}?${params}`
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

const sky = (code: unknown): Sky | null => {
  const value = num(code)
  return value === null ? null : skyFromCode(value)
}

function parseNow(data: unknown): CurrentWind | null {
  if (!isRecord(data)) return null
  const time = typeof data.time === 'string' ? data.time : null
  const direction = num(data.wind_direction_10m)
  const speed = num(data.wind_speed_10m)
  if (time === null || direction === null || speed === null || speed < 0) return null
  const gust = num(data.wind_gusts_10m)
  const speedKt = mpsToKt(speed)
  return {
    time,
    directionDeg: direction,
    speedKt,
    gustKt: gust === null ? null : mpsToKt(gust),
    sky: sky(data.weather_code),
    hint: runwayHint(direction, speedKt),
  }
}

/** The hourly winds of each local date, in knots; hours with a missing value are skipped. */
function hourlyByDate(data: unknown): Map<string, WindSample[]> {
  const byDate = new Map<string, WindSample[]>()
  if (!isRecord(data)) return byDate
  const times = list(data.time)
  const speeds = list(data.wind_speed_10m)
  const directions = list(data.wind_direction_10m)
  times.forEach((time, i) => {
    const speed = num(speeds[i])
    const direction = num(directions[i])
    if (typeof time !== 'string' || speed === null || direction === null || speed < 0) return
    const date = time.slice(0, 10)
    byDate.set(date, [
      ...(byDate.get(date) ?? []),
      { directionDeg: direction, speedKt: mpsToKt(speed) },
    ])
  })
  return byDate
}

export function parseWeather(data: unknown): Weather {
  if (!isRecord(data)) throw new Error('expected an object')
  const now = parseNow(data.current)
  const hours = hourlyByDate(data.hourly)
  const daily = isRecord(data.daily) ? data.daily : {}
  const dailyDates = list(daily.time).filter((t): t is string => typeof t === 'string')
  // Today, in airport time: the observation's date, else the first daily date (Open-Meteo
  // starts its days with today), else the first hour's.
  const today = now?.time.slice(0, 10) ?? dailyDates[0] ?? [...hours.keys()].sort()[0]
  if (today === undefined) return { now, days: [] }
  const dates = forecastDates([...dailyDates, ...hours.keys()], today)
  const days = dates.flatMap((date): DayForecast[] => {
    const wind = dominantWind(hours.get(date) ?? [])
    if (!wind) return []
    const i = dailyDates.indexOf(date)
    const gust = i < 0 ? null : num(list(daily.wind_gusts_10m_max)[i])
    const precipitation = i < 0 ? null : num(list(daily.precipitation_sum)[i])
    return [
      {
        date,
        directionDeg: wind.directionDeg,
        speedKt: wind.speedKt,
        gustKt: gust === null ? null : mpsToKt(gust),
        sky: i < 0 ? null : sky(list(daily.weather_code)[i]),
        precipitationMm: precipitation,
        hint: runwayHint(wind.directionDeg, wind.speedKt),
      },
    ]
  })
  return { now, days }
}

/** Pass the view's `signal` so a newer request (or leaving the screen) cancels this one. */
export function fetchWeather(
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<Weather> {
  return fetchJson(buildWeatherUrl(), parseWeather, options)
}
