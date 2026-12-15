/**
 * DOMAIN — one aircraft as the dashboard sees it, whatever its source (OpenSky or the sample).
 */
import type { LatLon } from '@/domain/geo'

export interface Aircraft {
  /** ICAO 24-bit address, lower-case hex. */
  icao24: string
  callsign: string | null
  originCountry: string | null
  lat: number
  lon: number
  /** Metres above mean sea level (geometric, else barometric); null when unknown. */
  altitudeM: number | null
  onGround: boolean
  /** Ground speed, m/s. */
  velocityMs: number | null
  /** True track over ground, degrees clockwise from north. */
  trackDeg: number | null
  /** m/s, positive when climbing. */
  verticalRateMs: number | null
  /** ADS-B emitter category as numbered by OpenSky (0–20); null when not sent. */
  category: number | null
  /** ICAO aircraft type designator (A320, B77W, ...), when the source knows it. */
  typeCode: string | null
  /** Unix seconds of the last position. */
  positionTime: number | null
  /** Earlier positions, oldest first, when the source has them (the sample does). */
  track?: TrackFix[]
}

/** An earlier position of an aircraft; without an altitude, its current one is used. */
export interface TrackFix extends LatLon {
  altitudeM?: number | null
}

/** Where the aircraft on the map come from. */
export type TrafficSource = 'live' | 'sample'
