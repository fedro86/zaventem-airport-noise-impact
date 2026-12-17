/**
 * DOMAIN — the app's own types for traffic and weather, shared by services (which build them),
 * views (which wire them) and patterns (which show them). Types only.
 */
import type { RunwayHint } from '@/domain/runwayHint'
import type { SkyKind } from '@/domain/weather'

export interface Aircraft {
  /** ICAO 24-bit address, hex. */
  id: string
  callsign: string | null
  lat: number
  lon: number
  /** Geometric altitude, else barometric; 0 on the ground. */
  altitudeM: number
  onGround: boolean
  /** Ground speed, m/s. */
  speedMps: number | null
  /** Track over ground, degrees true. */
  headingDeg: number | null
  /** ADS-B emitter category (OpenSky's numbering), when sent. */
  category: number | null
  /** ICAO type designator: OpenSky's state vectors don't carry it; the sample does. */
  typeCode: string | null
}

export interface Sky {
  kind: SkyKind
  label: string
}

export interface CurrentWind {
  /** Local observation time, as Open-Meteo gives it (YYYY-MM-DDTHH:mm, airport time). */
  time: string
  /** Where the wind comes from, degrees true. */
  directionDeg: number
  speedKt: number
  gustKt: number | null
  sky: Sky | null
  hint: RunwayHint
}

export interface DayForecast {
  /** Local date, YYYY-MM-DD. */
  date: string
  /** The day's dominant wind (vector mean of the hours). */
  directionDeg: number
  speedKt: number
  gustKt: number | null
  sky: Sky | null
  precipitationMm: number | null
  hint: RunwayHint
}

export interface Weather {
  now: CurrentWind | null
  days: DayForecast[]
}
