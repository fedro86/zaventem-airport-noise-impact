/**
 * Pure domain types shared across services, domain logic, views and UI components.
 * Contains no side effects or runtime dependencies.
 */

export type RunwayId = '25' | '07' | '01' | '19'

export type RunwayGroup = '25' | '07' | '01/19'

export interface RunwayHint {
  runway: RunwayId
  group: RunwayGroup
  tag: string
  corridor: string
  headwindKt: number
  tailwindKt: number
  crosswindKt: number
  reason: string
}

export interface AircraftTrackPoint {
  lat: number
  lon: number
  altitudeM: number | null
  timestamp: number
}

export interface AircraftState {
  icao24: string
  callsign: string
  originCountry: string
  lat: number
  lon: number
  altitudeM: number | null
  onGround: boolean
  velocityMs: number | null
  trueTrackDeg: number | null
  verticalRateMs: number | null
  category: number | null
  typeCode: string | null
  lastContact: number
  /** Chronological short track (oldest -> current position). */
  track: AircraftTrackPoint[]
}

export interface NoiseEstimate {
  dbA: number
  source: 'type' | 'category' | 'fallback'
  matchedKey: string
  label: string
}

export interface NoiseTableEntry {
  key: string
  kind: 'category' | 'type'
  label: string
  placeholderDbA: number
}

export interface KernelSample {
  lat: number
  lon: number
  weight: number
  dbA: number
  altitudeM: number
  recency: number
}

export interface SkyCondition {
  code: number
  label: string
  icon: string
}

export interface CurrentWind {
  observedAt: string
  speedKt: number
  directionDeg: number
  gustKt: number | null
  sky: SkyCondition
  runwayHint: RunwayHint
}

export interface DailyForecastDay {
  date: string
  sky: SkyCondition
  windSpeedMaxKt: number | null
  windGustMaxKt: number | null
  windDirectionDominantDeg: number | null
  precipitationSumMm: number | null
  precipitationProbabilityMaxPct: number | null
  runwayHint: RunwayHint | null
}

export interface WeatherPayload {
  current: CurrentWind | null
  daily: DailyForecastDay[]
  fetchedAt: string
}

export type PanelStatus = 'loading' | 'ready' | 'empty' | 'error'

export type TrafficSource = 'live' | 'sample'

export interface LatLonPoint {
  lat: number
  lon: number
}

export interface StudyBounds {
  lamin: number
  lamax: number
  lomin: number
  lomax: number
}
