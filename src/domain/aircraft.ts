/**
 * DOMAIN — one aircraft as the app knows it, whatever its source (OpenSky or the bundled
 * sample): aviation units (feet, knots, feet per minute), nulls where the source has no value.
 */
import type { LatLon } from '@/domain/airport'

export interface Aircraft {
  /** ICAO 24-bit address, lower-case hex: the stable key. */
  icao24: string
  /** Flight's call sign, trimmed; null when not broadcast. */
  callsign: string | null
  /** ICAO aircraft type designator (A320, B77W); OpenSky's states do not carry it. */
  typeCode: string | null
  /** ADS-B emitter category, OpenSky's numbering (0–20); null when unknown. */
  category: number | null
  position: LatLon
  /** Barometric altitude (geometric when barometric is missing); null when unknown. */
  altitudeFt: number | null
  onGround: boolean
  speedKt: number | null
  /** True track over ground, degrees clockwise from north. */
  trackDeg: number | null
  /** Climb (positive) or descent rate. */
  verticalRateFpm: number | null
}

/** Where the aircraft list came from. */
export type TrafficSource = 'live' | 'sample'

/** How often live positions are polled, when the user turns polling on. */
export const POLL_INTERVAL_S = 30
