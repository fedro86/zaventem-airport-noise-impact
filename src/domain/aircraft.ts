/**
 * DOMAIN — the app's own shape of an aircraft, whatever its source (OpenSky or the bundled
 * sample). Types only.
 */

/** A past position of an aircraft. */
export interface TrackPoint {
  lat: number
  lon: number
  /** Metres above sea level; null when unknown. */
  altitudeM: number | null
}

export interface Aircraft {
  /** ICAO 24-bit address, lower-case hex. */
  id: string
  callsign: string | null
  lat: number
  lon: number
  /** Barometric (else geometric) altitude in metres; null when unknown. */
  altitudeM: number | null
  onGround: boolean
  /** Ground speed in m/s. */
  speedMs: number | null
  /** True track in degrees clockwise from north. */
  headingDeg: number | null
  /** Climb (positive) or descent rate in m/s. */
  verticalRateMs: number | null
  /** ADS-B emitter category as OpenSky numbers it, when sent. */
  category: number | null
  /** ICAO type designator (A320, B738...), when known: OpenSky's states do not carry it. */
  typeCode: string | null
  /** Earlier positions, most recent first. Empty when only the current one is known. */
  trail: TrackPoint[]
}
