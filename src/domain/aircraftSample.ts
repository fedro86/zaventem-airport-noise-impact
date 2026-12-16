/**
 * DOMAIN — a bundled sample of aircraft around EBBR, shown when OpenSky cannot be reached or
 * when the page is opened with `?sample=1`. Made-up but plausible: departures climbing out on
 * runway 25 toward Brussels, arrivals on the approach from the east, a few on the ground, one
 * helicopter, overflights at cruise altitude. Same type as live positions, same noise path.
 */
import { METRES_PER_DEGREE, type Aircraft } from '@/domain/aircraft'

/** A point `km` from (lat, lon) along a true heading. */
function along(lat: number, lon: number, headingDeg: number, km: number): [number, number] {
  const heading = (headingDeg * Math.PI) / 180
  const metres = km * 1000
  return [
    lat + (metres * Math.cos(heading)) / METRES_PER_DEGREE,
    lon + (metres * Math.sin(heading)) / (METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180)),
  ]
}

type Flight = [
  callsign: string,
  typeCode: string | null,
  category: number | null,
  position: [number, number],
  altitudeM: number,
  velocityMps: number,
  headingDeg: number,
  verticalRateMps: number,
  onGround?: boolean,
]

/** Start of the runway 25R take-off roll and the threshold of the approach from the east. */
const ROLL_25: [number, number] = [50.889, 4.503]
const THRESHOLD_25: [number, number] = [50.893, 4.522]

const flights: Flight[] = [
  // Departures on 25, climbing toward Brussels.
  ['BEL3MA', 'A320', 4, along(...ROLL_25, 244, 2), 180, 85, 244, 12],
  ['TUI7RF', 'B738', 4, along(...ROLL_25, 244, 5), 620, 95, 244, 13],
  ['BEL41K', 'A333', 6, along(...ROLL_25, 244, 8), 1050, 110, 246, 11],
  ['RYR2LB', 'B38M', 4, along(...ROLL_25, 247, 12), 1600, 125, 250, 12],
  ['QTR8CX', 'B77W', 6, along(...ROLL_25, 250, 17), 2300, 140, 262, 10],
  ['EJU45VG', 'A21N', 4, along(...ROLL_25, 236, 23), 3100, 150, 214, 9],
  // Arrivals on the approach to 25 from the east (about a 3° glide).
  ['BEL8PX', 'A20N', 4, along(...THRESHOLD_25, 64, 3), 170, 72, 244, -3.8],
  ['DLH4TK', 'E190', 3, along(...THRESHOLD_25, 64, 7), 380, 75, 244, -3.9],
  ['ETD55B', 'B789', 6, along(...THRESHOLD_25, 64, 12), 640, 80, 244, -4],
  ['KLM1725', 'E195', 3, along(...THRESHOLD_25, 66, 18), 960, 85, 244, -4],
  ['FDX5170', 'MD11', 6, along(...THRESHOLD_25, 70, 26), 1500, 105, 236, -4.5],
  ['BCS6PN', 'B763', 6, along(...THRESHOLD_25, 52, 34), 2100, 120, 226, -5],
  // On the ground at the airport.
  ['BEL2DC', 'A319', 4, [50.9008, 4.4812], 0, 6, 160, 0, true],
  ['SWR90Y', 'A320', 4, [50.8975, 4.4905], 0, 0, 0, 0, true],
  ['AEE6KN', 'AT76', 3, [50.9042, 4.4741], 0, 8, 244, 0, true],
  // Others: a helicopter over Brussels, a light aircraft, unknowns, overflights.
  ['OOMED', null, 8, [50.838, 4.37], 320, 55, 120, 0],
  ['OOVLA', 'C172', 2, [50.97, 4.31], 750, 50, 40, 1],
  ['GAT01', null, null, [50.78, 4.6], 1800, 115, 310, -2],
  ['AFR1027', 'A321', 4, along(50.9, 4.48, 330, 30), 10_400, 230, 120, 0],
  ['UAE183', 'B77W', 6, along(50.9, 4.48, 160, 25), 11_200, 245, 300, 0],
]

export const SAMPLE_AIRCRAFT: readonly Aircraft[] = flights.map(
  (
    [
      callsign,
      typeCode,
      category,
      [lat, lon],
      altitudeM,
      velocityMps,
      headingDeg,
      verticalRateMps,
      onGround,
    ],
    index,
  ) => ({
    icao24: `5a${(index + 0x1000).toString(16)}`,
    callsign,
    lat,
    lon,
    altitudeM,
    onGround: onGround ?? false,
    velocityMps,
    headingDeg,
    verticalRateMps,
    category,
    typeCode,
  }),
)
