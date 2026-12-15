import { EBBR_CENTER, EBBR_TIMEZONE } from './constants'

export type RunwayDesignator = '25' | '07' | '01' | '19'
export type RunwayGroup = '25' | '07' | '01/19'

export interface RunwayHint {
  runway: RunwayDesignator
  group: RunwayGroup
  tag: string
  corridorLabel: string
  reason: string
  isCalmFallback: boolean
  tailwindOn25Kt: number
  headwindKt: number
  extraHeadwindVs25Kt: number
}

export type WeatherCategory =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm'
  | 'unknown'

export interface WeatherDescription {
  code: number | null
  label: string
  category: WeatherCategory
}

export interface CurrentWind {
  time: string | null
  speedKt: number | null
  gustKt: number | null
  directionDeg: number | null
  cardinal: string
  weather: WeatherDescription
  runwayHint: RunwayHint
}

export interface ForecastDay {
  date: string
  windSpeedMaxKt: number | null
  windGustMaxKt: number | null
  windDirectionDeg: number | null
  cardinal: string
  precipitationMm: number | null
  precipitationProbabilityPct: number | null
  weather: WeatherDescription
  runwayHint: RunwayHint
}

export interface WeatherData {
  timezone: string
  current: CurrentWind | null
  forecast: ForecastDay[]
  partialNotices: string[]
}

export const RUNWAY_HINT_DISCLAIMER =
  'Wind-only runway hint — actual runway assignment depends on ATC, preferential noise schedules, and traffic.'

/**
 * True runway headings at Brussels Airport (EBBR):
 * - 25R/25L: 248° (departures west-southwest toward Brussels-Capital Region)
 * - 07L/07R: 068° (departures east-northeast toward eastern Flemish belt)
 * - 01/19: 015° / 195° (cross runway)
 */
export const RUNWAY_TRUE_HEADINGS: Record<RunwayDesignator, number> = {
  '25': 248,
  '07': 68,
  '01': 15,
  '19': 195
}

const KMH_PER_KNOT = 1.852
const MS_PER_KNOT = 0.5144444444
const MPH_PER_KNOT = 1.150779448

export function kmhToKnots(kmh: number): number {
  return kmh / KMH_PER_KNOT
}

export function msToKnots(ms: number): number {
  return ms / MS_PER_KNOT
}

export function mphToKnots(mph: number): number {
  return mph / MPH_PER_KNOT
}

export function knotsToKmh(knots: number): number {
  return knots * KMH_PER_KNOT
}

export function convertSpeedToKnots(value: number, unit?: string | null): number {
  if (!Number.isFinite(value)) return NaN
  const normalized = (unit ?? 'kn').trim().toLowerCase()
  if (normalized === 'kn' || normalized === 'kt' || normalized === 'kts' || normalized === 'knots') {
    return value
  }
  if (normalized === 'km/h' || normalized === 'kmh' || normalized === 'kph') {
    return kmhToKnots(value)
  }
  if (normalized === 'm/s' || normalized === 'ms' || normalized === 'mps') {
    return msToKnots(value)
  }
  if (normalized === 'mp/h' || normalized === 'mph') {
    return mphToKnots(value)
  }
  return value
}

export function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360
}

const CARDINAL_POINTS = [
  'N', 'NNE', 'NE', 'ENE',
  'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW',
  'W', 'WNW', 'NW', 'NNW'
] as const

export function degreesToCardinal(deg: number | null): string {
  if (deg == null || !Number.isFinite(deg)) return '—'
  const norm = normalizeDegrees(deg)
  const index = Math.round(norm / 22.5) % 16
  return CARDINAL_POINTS[index] ?? '—'
}

export function describeWeatherCode(code: number | null | undefined): WeatherDescription {
  if (code == null || !Number.isFinite(code)) {
    return { code: null, label: 'Unknown sky', category: 'unknown' }
  }
  const c = Math.round(code)
  if (c === 0) return { code: c, label: 'Clear sky', category: 'clear' }
  if (c === 1) return { code: c, label: 'Mainly clear', category: 'clear' }
  if (c === 2) return { code: c, label: 'Partly cloudy', category: 'partly-cloudy' }
  if (c === 3) return { code: c, label: 'Overcast', category: 'cloudy' }
  if (c === 45 || c === 48) return { code: c, label: 'Fog', category: 'fog' }
  if (c >= 51 && c <= 57) return { code: c, label: 'Drizzle', category: 'drizzle' }
  if (c >= 61 && c <= 67) return { code: c, label: 'Rain', category: 'rain' }
  if (c >= 71 && c <= 77) return { code: c, label: 'Snow', category: 'snow' }
  if (c >= 80 && c <= 82) return { code: c, label: 'Rain showers', category: 'rain' }
  if (c === 85 || c === 86) return { code: c, label: 'Snow showers', category: 'snow' }
  if (c >= 95 && c <= 99) return { code: c, label: 'Thunderstorm', category: 'storm' }
  return { code: c, label: `WMO ${c}`, category: 'unknown' }
}

export function headwindComponentKt(
  windDirectionDeg: number,
  windSpeedKt: number,
  runwayHeadingDeg: number
): number {
  const diffRad = ((windDirectionDeg - runwayHeadingDeg) * Math.PI) / 180
  return windSpeedKt * Math.cos(diffRad)
}

function corridorForRunway(runway: RunwayDesignator): {
  group: RunwayGroup
  tag: string
  corridorLabel: string
} {
  if (runway === '25') {
    return {
      group: '25',
      tag: 'RWY 25',
      corridorLabel: 'Departures toward Brussels (W)'
    }
  }
  if (runway === '07') {
    return {
      group: '07',
      tag: 'RWY 07',
      corridorLabel: 'Departures toward eastern Flemish belt (E)'
    }
  }
  return {
    group: '01/19',
    tag: `RWY ${runway} (01/19)`,
    corridorLabel: 'Cross runway 01/19'
  }
}

/**
 * Wind-only EBBR runway hint:
 * - Under 3 kt (or missing wind data), the hint stays with Runway 25.
 * - Runway 25 is kept when it has at most 5 kt of tailwind AND no other runway
 *   has more than 2 kt of extra headwind compared to Runway 25.
 * - Otherwise selects the runway (07, 01, or 19) with the greatest headwind.
 */
export function computeRunwayHint(
  windDirectionDeg: number | null,
  windSpeedKt: number | null
): RunwayHint {
  if (
    windSpeedKt == null ||
    !Number.isFinite(windSpeedKt) ||
    windSpeedKt < 3 ||
    windDirectionDeg == null ||
    !Number.isFinite(windDirectionDeg)
  ) {
    const safeSpeed = windSpeedKt != null && Number.isFinite(windSpeedKt) ? Math.max(0, windSpeedKt) : 0
    const hw25 =
      windDirectionDeg != null && Number.isFinite(windDirectionDeg)
        ? headwindComponentKt(windDirectionDeg, safeSpeed, RUNWAY_TRUE_HEADINGS['25'])
        : 0
    const meta = corridorForRunway('25')
    return {
      runway: '25',
      ...meta,
      reason: 'Light wind (< 3 kt) — stays on preferential Runway 25.',
      isCalmFallback: true,
      tailwindOn25Kt: Math.max(0, -hw25),
      headwindKt: hw25,
      extraHeadwindVs25Kt: 0
    }
  }

  const speed = Math.max(0, windSpeedKt)
  const dir = normalizeDegrees(windDirectionDeg)

  const hw25 = headwindComponentKt(dir, speed, RUNWAY_TRUE_HEADINGS['25'])
  const tailwindOn25Kt = Math.max(0, -hw25)

  const others: RunwayDesignator[] = ['07', '01', '19']
  let bestOther: RunwayDesignator = '07'
  let bestOtherHw = -Infinity

  for (const rwy of others) {
    const hw = headwindComponentKt(dir, speed, RUNWAY_TRUE_HEADINGS[rwy])
    if (hw > bestOtherHw) {
      bestOtherHw = hw
      bestOther = rwy
    }
  }

  const extraHeadwindVs25Kt = bestOtherHw - hw25
  const EPS = 1e-9

  if (tailwindOn25Kt <= 5 + EPS && extraHeadwindVs25Kt <= 2 + EPS) {
    const meta = corridorForRunway('25')
    const reason =
      tailwindOn25Kt > 0.05
        ? `Tailwind on 25 is ${tailwindOn25Kt.toFixed(1)} kt (≤ 5 kt) with ≤ 2 kt extra headwind elsewhere.`
        : `Favorable headwind (${hw25.toFixed(1)} kt) keeps preferential Runway 25.`
    return {
      runway: '25',
      ...meta,
      reason,
      isCalmFallback: false,
      tailwindOn25Kt,
      headwindKt: hw25,
      extraHeadwindVs25Kt: Math.max(0, extraHeadwindVs25Kt)
    }
  }

  const meta = corridorForRunway(bestOther)
  const reason =
    tailwindOn25Kt > 5 + EPS
      ? `Runway 25 tailwind (${tailwindOn25Kt.toFixed(1)} kt) exceeds 5 kt; Runway ${bestOther} offers ${bestOtherHw.toFixed(1)} kt headwind.`
      : `Runway ${bestOther} gains +${extraHeadwindVs25Kt.toFixed(1)} kt extra headwind (> 2 kt) over Runway 25.`

  return {
    runway: bestOther,
    ...meta,
    reason,
    isCalmFallback: false,
    tailwindOn25Kt,
    headwindKt: bestOtherHw,
    extraHeadwindVs25Kt
  }
}

export interface OpenMeteoUrlOptions {
  latitude?: number
  longitude?: number
  timezone?: string
  forecastDays?: number
}

export function buildOpenMeteoUrl(options: OpenMeteoUrlOptions = {}): string {
  const lat = options.latitude ?? EBBR_CENTER.lat
  const lon = options.longitude ?? EBBR_CENTER.lon
  const timezone = options.timezone ?? EBBR_TIMEZONE
  const forecastDays = options.forecastDays ?? 5

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code',
    daily:
      'weather_code,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,precipitation_sum,precipitation_probability_max',
    wind_speed_unit: 'kn',
    timezone,
    forecast_days: String(forecastDays)
  })

  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function formatBrusselsTodayDate(now = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: EBBR_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now)
    const y = parts.find(p => p.type === 'year')?.value
    const m = parts.find(p => p.type === 'month')?.value
    const d = parts.find(p => p.type === 'day')?.value
    if (y && m && d) return `${y}-${m}-${d}`
  } catch {
    // Fallback to UTC date string if Intl timezone fails
  }
  return now.toISOString().slice(0, 10)
}

function extractDatePrefix(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/)
  return match ? match[1]! : null
}

/**
 * Parses an Open-Meteo JSON response into CurrentWind + next 3 local forecast days (excluding today).
 * Resilient to partial or empty payloads: never throws on missing nested fields.
 */
export function parseOpenMeteoPayload(
  raw: unknown,
  options: { referenceTodayDate?: string } = {}
): WeatherData {
  const root = asRecord(raw)
  if (!root) {
    throw new Error('Malformed Open-Meteo payload: expected a JSON object.')
  }

  const timezone = typeof root.timezone === 'string' && root.timezone ? root.timezone : EBBR_TIMEZONE
  const partialNotices: string[] = []

  const currentRaw = asRecord(root.current)
  const currentUnits = asRecord(root.current_units)
  const speedUnit = typeof currentUnits?.wind_speed_10m === 'string' ? currentUnits.wind_speed_10m : 'kn'
  const gustUnit = typeof currentUnits?.wind_gusts_10m === 'string' ? currentUnits.wind_gusts_10m : speedUnit

  let current: CurrentWind | null = null
  if (currentRaw) {
    const rawSpeed = asFiniteNumber(currentRaw.wind_speed_10m)
    const rawGust = asFiniteNumber(currentRaw.wind_gusts_10m)
    const directionDeg = asFiniteNumber(currentRaw.wind_direction_10m)
    const weatherCode = asFiniteNumber(currentRaw.weather_code)
    const time = typeof currentRaw.time === 'string' && currentRaw.time ? currentRaw.time : null

    const hasAnyCurrentMetric =
      rawSpeed !== null || rawGust !== null || directionDeg !== null || weatherCode !== null

    if (hasAnyCurrentMetric) {
      const speedKt = rawSpeed !== null ? convertSpeedToKnots(rawSpeed, speedUnit) : null
      const gustKt = rawGust !== null ? convertSpeedToKnots(rawGust, gustUnit) : null
      const normalizedDir = directionDeg !== null ? normalizeDegrees(directionDeg) : null

      if (speedKt === null || normalizedDir === null) {
        partialNotices.push('Current wind observation is partially incomplete.')
      }

      current = {
        time,
        speedKt,
        gustKt,
        directionDeg: normalizedDir,
        cardinal: degreesToCardinal(normalizedDir),
        weather: describeWeatherCode(weatherCode),
        runwayHint: computeRunwayHint(normalizedDir, speedKt)
      }
    } else {
      partialNotices.push('Current wind observation block was empty.')
    }
  } else {
    partialNotices.push('Current wind observation missing from response.')
  }

  // Determine local "today" date to strictly exclude today from the 3-day forecast
  const todayDate =
    options.referenceTodayDate ??
    extractDatePrefix(current?.time) ??
    formatBrusselsTodayDate()

  const dailyRaw = asRecord(root.daily)
  const dailyUnits = asRecord(root.daily_units)
  const dailySpeedUnit =
    typeof dailyUnits?.wind_speed_10m_max === 'string' ? dailyUnits.wind_speed_10m_max : 'kn'
  const dailyGustUnit =
    typeof dailyUnits?.wind_gusts_10m_max === 'string'
      ? dailyUnits.wind_gusts_10m_max
      : dailySpeedUnit

  const forecast: ForecastDay[] = []
  if (dailyRaw && Array.isArray(dailyRaw.time)) {
    const times = dailyRaw.time
    const speeds = Array.isArray(dailyRaw.wind_speed_10m_max) ? dailyRaw.wind_speed_10m_max : []
    const gusts = Array.isArray(dailyRaw.wind_gusts_10m_max) ? dailyRaw.wind_gusts_10m_max : []
    const dirs = Array.isArray(dailyRaw.wind_direction_10m_dominant)
      ? dailyRaw.wind_direction_10m_dominant
      : []
    const codes = Array.isArray(dailyRaw.weather_code) ? dailyRaw.weather_code : []
    const precips = Array.isArray(dailyRaw.precipitation_sum) ? dailyRaw.precipitation_sum : []
    const precipProbs = Array.isArray(dailyRaw.precipitation_probability_max)
      ? dailyRaw.precipitation_probability_max
      : []

    for (let i = 0; i < times.length; i++) {
      const dateStr = extractDatePrefix(times[i])
      if (!dateStr || dateStr <= todayDate) continue
      if (forecast.length >= 3) break

      const rawSpeed = asFiniteNumber(speeds[i])
      const rawGust = asFiniteNumber(gusts[i])
      const rawDir = asFiniteNumber(dirs[i])
      const rawCode = asFiniteNumber(codes[i])
      const precipitationMm = asFiniteNumber(precips[i])
      const precipitationProbabilityPct = asFiniteNumber(precipProbs[i])

      const windSpeedMaxKt =
        rawSpeed !== null ? convertSpeedToKnots(rawSpeed, dailySpeedUnit) : null
      const windGustMaxKt =
        rawGust !== null ? convertSpeedToKnots(rawGust, dailyGustUnit) : null
      const windDirectionDeg = rawDir !== null ? normalizeDegrees(rawDir) : null

      forecast.push({
        date: dateStr,
        windSpeedMaxKt,
        windGustMaxKt,
        windDirectionDeg,
        cardinal: degreesToCardinal(windDirectionDeg),
        precipitationMm,
        precipitationProbabilityPct,
        weather: describeWeatherCode(rawCode),
        runwayHint: computeRunwayHint(windDirectionDeg, windSpeedMaxKt)
      })
    }

    if (forecast.length === 0) {
      partialNotices.push('No upcoming local forecast days found after today.')
    } else if (forecast.length < 3) {
      partialNotices.push(`Only ${forecast.length} of 3 upcoming forecast days were returned.`)
    }
  } else {
    partialNotices.push('3-day forecast block missing from response.')
  }

  return {
    timezone,
    current,
    forecast,
    partialNotices
  }
}
