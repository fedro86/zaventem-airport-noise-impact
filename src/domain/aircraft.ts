/**
 * DOMAIN — the app's own picture of one aircraft, whatever its source (OpenSky or the bundled
 * sample): both go through the same noise path (noiseField.ts).
 */
export interface Aircraft {
  /** ICAO 24-bit address, hex. */
  icao24: string
  callsign: string | null
  lat: number
  lon: number
  /** Barometric altitude, else geometric, in metres; null when unknown. */
  altitudeM: number | null
  onGround: boolean
  /** Ground speed in m/s. */
  velocityMs: number | null
  /** True track in degrees, clockwise from north. */
  trackDeg: number | null
  /** Vertical rate in m/s, positive when climbing. */
  verticalRateMs: number | null
  /** ADS-B emitter category as OpenSky numbers it (0–20); null when not sent. */
  category: number | null
  /** ICAO type designator (A320, B744), when known: OpenSky's state vectors don't carry it. */
  typeCode: string | null
}
