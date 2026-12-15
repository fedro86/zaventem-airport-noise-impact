/** One point of an aircraft's recent path. Altitude in metres above mean sea level. */
export interface TrackPoint {
  lat: number
  lon: number
  altitudeM: number
}

/** Normalised aircraft state, shared by the live OpenSky feed and the bundled sample. */
export interface Aircraft {
  icao24: string
  callsign: string | null
  originCountry: string | null
  lat: number
  lon: number
  /** Barometric altitude, else geometric altitude, in metres. 0 when on the ground. */
  altitudeM: number
  onGround: boolean
  /** Ground speed in m/s, when known. */
  velocityMs: number | null
  /** True track in degrees clockwise from north, when known. */
  trackDeg: number | null
  /** Vertical rate in m/s (positive = climbing), when known. */
  verticalRateMs: number | null
  /** ADS-B emitter category (OpenSky numbering, 0–20), when known. */
  category: number | null
  /** ICAO aircraft type designator (A320, B738, …) when known. OpenSky states do not include it. */
  typeCode: string | null
  /** Recent path, oldest first, ending near the current position. Optional. */
  track?: TrackPoint[]
}
