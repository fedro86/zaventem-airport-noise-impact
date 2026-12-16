import { EBBR, RUNWAYS } from './geo'
import { fetchJson, FetchError, finiteOrNull, isRecord } from './http'

export const OPEN_METEO_BASE = 'https://api.open-meteo.com/v1/forecast'
export const TIMEZONE = 'Europe/Brussels'

export const CURRENT_FIELDS = ['wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'weather_code', 'cloud_cover'] as const
export const DAILY_FIELDS = [
  'weather_code',
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
  'wind_direction_10m_dominant',
  'precipitation_sum',
  'precipitation_probability_max'
] as const

/** Open-Meteo forecast URL for EBBR: knots, local days, today + 3 more. */
export function buildWeatherUrl(lat: number = EBBR.lat, lon: number = EBBR.lon): string {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current: CURRENT_FIELDS.join(','),
    daily: DAILY_FIELDS.join(','),
    wind_speed_unit: 'kn',
    timezone: TIMEZONE,
    forecast_days: '4'
  })
  return `${OPEN_METEO_BASE}?${params.toString()}`
}

/* Units ---------------------------------------------------------------------------- */

const TO_KNOTS: Record<string, number> = {
  'kn': 1,
  'kt': 1,
  'kts': 1,
  'km/h': 1 / 1.852,
  'kmh': 1 / 1.852,
  'm/s': 3600 / 1852,
  'ms': 3600 / 1852,
  'mph': 1609.344 / 1852,
  'mp/h': 1609.344 / 1852
}

/**
 * Convert a wind speed to knots. A missing unit is taken as knots (that is what we ask
 * for); an unknown unit gives null rather than a wrong number.
 */
export function toKnots(value: unknown, unit: unknown): number | null {
  const v = finiteOrNull(value)
  if (v === null) return null
  const key = typeof unit === 'string' ? unit.trim().toLowerCase() : 'kn'
  const factor = TO_KNOTS[key || 'kn']
  return factor === undefined ? null : v * factor
}

/* Sky ------------------------------------------------------------------------------ */

export function skyLabel(code: number | null): string | null {
  if (code === null) return null
  if (code === 0) return 'Clear'
  if (code === 1) return 'Mainly clear'
  if (code === 2) return 'Partly cloudy'
  if (code === 3) return 'Overcast'
  if (code === 45 || code === 48) return 'Fog'
  if (code >= 51 && code <= 57) return 'Drizzle'
  if (code >= 61 && code <= 67) return 'Rain'
  if (code >= 71 && code <= 77) return 'Snow'
  if (code >= 80 && code <= 82) return 'Showers'
  if (code === 85 || code === 86) return 'Snow showers'
  if (code >= 95) return 'Thunderstorm'
  return null
}

export function skySymbol(code: number | null): string {
  if (code === null) return '·'
  if (code <= 1) return '☀'
  if (code === 2) return '⛅'
  if (code === 3) return '☁'
  if (code === 45 || code === 48) return '🌫'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '❄'
  if (code >= 95) return '⛈'
  if (code >= 51) return '🌧'
  return '·'
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']

export function compassPoint(deg: number): string {
  const d = ((deg % 360) + 360) % 360
  return COMPASS[Math.round(d / 22.5) % 16]!
}

/* Runway hint ---------------------------------------------------------------------- */

export type RunwayId = (typeof RUNWAYS)[number]['id']

export interface RunwayComponent {
  runway: RunwayId
  /** positive = headwind, negative = tailwind (knots) */
  headwind: number
  crosswind: number
}

export interface RunwayHint {
  runway: RunwayId
  /** short label for chips */
  tag: string
  /** what this means for the noise picture */
  area: string
  reason: string
  components: RunwayComponent[]
}

export const CALM_KT = 3
export const MAX_TAILWIND_25_KT = 5
export const MAX_EXTRA_HEADWIND_KT = 2

export function windComponents(directionFrom: number, speedKt: number): RunwayComponent[] {
  return RUNWAYS.map((r) => {
    const angle = ((directionFrom - r.heading) * Math.PI) / 180
    return {
      runway: r.id,
      headwind: speedKt * Math.cos(angle),
      crosswind: Math.abs(speedKt * Math.sin(angle))
    }
  })
}

const AREA: Record<RunwayId, { tag: string, area: string }> = {
  '25': { tag: 'RWY 25', area: 'Departures west, toward Brussels' },
  '07': { tag: 'RWY 07', area: 'Departures east, over the eastern Flemish belt' },
  '01': { tag: 'RWY 01', area: 'Cross runway, departures north' },
  '19': { tag: 'RWY 19', area: 'Cross runway, departures south' }
}

/**
 * Wind-only runway hint. Runway 25 is kept when its tailwind is at most 5 kt and no other
 * runway has more than 2 kt of extra headwind; below 3 kt the hint stays with 25.
 * Otherwise the runway with the most headwind is suggested. This ignores the official
 * preferential-runway scheme, time of day, runway works and crosswind limits.
 */
export function runwayHint(directionFrom: number | null, speedKt: number | null): RunwayHint | null {
  if (speedKt === null || !Number.isFinite(speedKt)) return null
  const make = (runway: RunwayId, reason: string, components: RunwayComponent[]): RunwayHint =>
    ({ runway, ...AREA[runway], reason, components })

  if (speedKt < CALM_KT) return make('25', `Light wind (< ${CALM_KT} kt): preferred runway 25`, [])
  if (directionFrom === null || !Number.isFinite(directionFrom)) return null

  const components = windComponents(directionFrom, speedKt)
  const r25 = components.find(c => c.runway === '25')!
  const best = components.reduce((a, b) => (b.headwind > a.headwind ? b : a))
  const tailwind25 = Math.max(0, -r25.headwind)
  const extra = best.headwind - r25.headwind

  if (tailwind25 <= MAX_TAILWIND_25_KT && extra <= MAX_EXTRA_HEADWIND_KT) {
    const reason = tailwind25 > 0
      ? `Tailwind on 25 is ${tailwind25.toFixed(1)} kt (≤ ${MAX_TAILWIND_25_KT}): 25 stays`
      : `Headwind on 25 is ${r25.headwind.toFixed(1)} kt: 25 stays`
    return make('25', reason, components)
  }

  const why = tailwind25 > MAX_TAILWIND_25_KT
    ? `tailwind on 25 would be ${tailwind25.toFixed(1)} kt`
    : `${best.runway} gets ${extra.toFixed(1)} kt more headwind than 25`
  return make(best.runway, `Wind favours ${best.runway}: ${why}`, components)
}

/* Payload parsing ------------------------------------------------------------------ */

export interface CurrentWind {
  time: string | null
  directionFrom: number
  speedKt: number
  gustKt: number | null
  weatherCode: number | null
  sky: string | null
  cloudCover: number | null
  hint: RunwayHint | null
}

export interface DayForecast {
  date: string
  directionFrom: number | null
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
  sky: string | null
  precipitationMm: number | null
  precipitationProbability: number | null
  hint: RunwayHint | null
}

export interface WeatherData {
  current: CurrentWind | null
  days: DayForecast[]
  /** human-readable notes about missing or unusable parts of the payload */
  issues: string[]
}

/** Today's date (YYYY-MM-DD) in Brussels. */
export function localToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

function parseCurrent(payload: Record<string, unknown>, issues: string[]): CurrentWind | null {
  const current = payload.current
  if (!isRecord(current)) {
    issues.push('Current conditions missing from the response')
    return null
  }
  const units = isRecord(payload.current_units) ? payload.current_units : {}
  const directionFrom = finiteOrNull(current.wind_direction_10m)
  const speedKt = toKnots(current.wind_speed_10m, units.wind_speed_10m)
  if (directionFrom === null || speedKt === null) {
    issues.push('Current wind speed or direction missing')
    return null
  }
  const weatherCode = finiteOrNull(current.weather_code)
  return {
    time: typeof current.time === 'string' ? current.time : null,
    directionFrom: ((directionFrom % 360) + 360) % 360,
    speedKt,
    gustKt: toKnots(current.wind_gusts_10m, units.wind_gusts_10m),
    weatherCode,
    sky: skyLabel(weatherCode),
    cloudCover: finiteOrNull(current.cloud_cover),
    hint: runwayHint(directionFrom, speedKt)
  }
}

function at(arr: unknown, i: number): unknown {
  return Array.isArray(arr) ? arr[i] : undefined
}

function parseDays(payload: Record<string, unknown>, today: string, issues: string[]): DayForecast[] {
  const daily = payload.daily
  if (!isRecord(daily) || !Array.isArray(daily.time)) {
    issues.push('Daily forecast missing from the response')
    return []
  }
  const units = isRecord(payload.daily_units) ? payload.daily_units : {}
  const days: DayForecast[] = []
  daily.time.forEach((date, i) => {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date <= today) return
    const directionFrom = finiteOrNull(at(daily.wind_direction_10m_dominant, i))
    const speedKt = toKnots(at(daily.wind_speed_10m_max, i), units.wind_speed_10m_max)
    const weatherCode = finiteOrNull(at(daily.weather_code, i))
    days.push({
      date,
      directionFrom,
      speedKt,
      gustKt: toKnots(at(daily.wind_gusts_10m_max, i), units.wind_gusts_10m_max),
      weatherCode,
      sky: skyLabel(weatherCode),
      precipitationMm: finiteOrNull(at(daily.precipitation_sum, i)),
      precipitationProbability: finiteOrNull(at(daily.precipitation_probability_max, i)),
      hint: runwayHint(directionFrom, speedKt)
    })
  })
  const next = days.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
  if (next.length < 3) issues.push(`Only ${next.length} of 3 forecast days available`)
  return next
}

/**
 * Parse an Open-Meteo forecast payload. Partial payloads yield partial data plus issues;
 * only a non-object payload or an API error object is treated as a failure.
 */
export function parseWeather(payload: unknown, now: Date = new Date()): WeatherData {
  if (!isRecord(payload)) throw new FetchError('parse', 'Weather payload is not an object')
  if (payload.error === true) {
    throw new FetchError('http', `Open-Meteo error: ${typeof payload.reason === 'string' ? payload.reason : 'unknown reason'}`)
  }
  const issues: string[] = []
  const current = parseCurrent(payload, issues)
  // "Today" is the local date of the current reading when present, else the clock.
  const today = current?.time && /^\d{4}-\d{2}-\d{2}/.test(current.time) ? current.time.slice(0, 10) : localToday(now)
  const days = parseDays(payload, today, issues)
  return { current, days, issues }
}

export async function fetchWeather(options: { fetchImpl?: typeof fetch, timeoutMs?: number, now?: Date } = {}): Promise<WeatherData> {
  const json = await fetchJson(buildWeatherUrl(), { timeoutMs: options.timeoutMs ?? 10_000, fetchImpl: options.fetchImpl })
  return parseWeather(json, options.now)
}
