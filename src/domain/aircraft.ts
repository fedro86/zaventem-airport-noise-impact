/**
 * DOMAIN — an aircraft as the app sees it (from OpenSky or the bundled sample) and the short
 * stretch of track it leaves behind, rebuilt by dead reckoning from its heading, speed and
 * vertical rate. Live positions and sample tracks both go through `trackStretch`.
 */

export interface Aircraft {
  /** ICAO 24-bit address, lowercase hex. */
  icao24: string
  callsign: string | null
  lat: number
  lon: number
  /** Barometric altitude (geometric if missing), metres; null when unknown. */
  altitudeM: number | null
  onGround: boolean
  /** Ground speed, metres per second. */
  velocityMps: number | null
  /** True track, degrees clockwise from north. */
  headingDeg: number | null
  /** Climb (+) or descent (-), metres per second. */
  verticalRateMps: number | null
  /** ADS-B emitter category, OpenSky numbering (0–20); null when not sent. */
  category: number | null
  /** ICAO aircraft type designator (A320, B738…), when known (the sample has them). */
  typeCode: string | null
}

export interface TrackPoint {
  lat: number
  lon: number
  altitudeM: number
  /** Seconds before the position report (0 is the aircraft itself). */
  ageS: number
}

/** How far back the stretch of track goes. */
export const TRAIL_S = 60
/** Spacing between the points of the stretch. */
export const TRAIL_STEP_S = 15
/** Metres in one degree of latitude (and of longitude at the equator). */
export const METRES_PER_DEGREE = 111_320

/**
 * The aircraft's position and the points it flew through over the last `TRAIL_S` seconds, newest
 * first. A stationary aircraft, or one without speed or heading, is a single point. Altitudes
 * come back by the vertical rate and never go below the ground. Null when the altitude is unknown
 * and the aircraft is not on the ground: its noise cannot be placed.
 */
export function trackStretch(aircraft: Aircraft): TrackPoint[] | null {
  const altitude = aircraft.onGround ? 0 : aircraft.altitudeM
  if (altitude === null) return null
  const here: TrackPoint = {
    lat: aircraft.lat,
    lon: aircraft.lon,
    altitudeM: Math.max(0, altitude),
    ageS: 0,
  }
  const speed = aircraft.velocityMps ?? 0
  if (speed <= 0 || aircraft.headingDeg === null) return [here]
  const heading = (aircraft.headingDeg * Math.PI) / 180
  const climb = aircraft.onGround ? 0 : (aircraft.verticalRateMps ?? 0)
  const lonScale = METRES_PER_DEGREE * Math.cos((aircraft.lat * Math.PI) / 180)
  const points = [here]
  for (let age = TRAIL_STEP_S; age <= TRAIL_S; age += TRAIL_STEP_S) {
    const back = speed * age
    points.push({
      lat: aircraft.lat - (back * Math.cos(heading)) / METRES_PER_DEGREE,
      lon: aircraft.lon - (back * Math.sin(heading)) / lonScale,
      altitudeM: Math.max(0, altitude - climb * age),
      ageS: age,
    })
  }
  return points
}

/** Live updates, when the user turns them on, poll OpenSky this often. */
export const POLL_S = 30
