/**
 * DOMAIN — a bundled sample of traffic around Brussels Airport, shown when OpenSky can't be
 * reached or with `?sample=1`. Invented but plausible: departures off runway 25R toward
 * Brussels, arrivals on 25L from the east, a cargo heavy, traffic on the ground, overflights.
 * Tracks are given by heading, speed and climb, like a live state vector, so the sample runs
 * through exactly the same noise path.
 */
import type { Aircraft } from '@/domain/aircraft'

type Row = [
  icao24: string,
  callsign: string,
  lat: number,
  lon: number,
  altitudeM: number,
  velocityMs: number,
  trackDeg: number,
  verticalRateMs: number,
  category: number,
  typeCode: string | null,
]

const ROWS: Row[] = [
  // Departures off 25R, climbing out toward Brussels and turning.
  ['44a8c1', 'BEL3PK', 50.8935, 4.4472, 240, 82, 245, 12, 4, 'A320'],
  ['44a8d2', 'BEL7CW', 50.8822, 4.4021, 820, 104, 245, 11, 4, 'A20N'],
  ['4ca7b3', 'RYR42LT', 50.8641, 4.3392, 1650, 128, 238, 9, 4, 'B38M'],
  ['3c4b26', 'DLH9KA', 50.8371, 4.2648, 2900, 150, 220, 8, 4, 'A321'],
  ['44d0f1', 'DHK45', 50.8879, 4.4255, 520, 95, 245, 10, 6, 'B763'],
  // Arrivals on 25L from the east, over the Flemish belt.
  ['4b1801', 'SWR78Q', 50.9124, 4.6011, 610, 74, 245, -3.5, 4, 'A20N'],
  ['400f2e', 'BAW398', 50.9273, 4.7298, 1280, 82, 248, -3.8, 4, 'A319'],
  ['48418c', 'KLM1729', 50.9452, 4.8102, 2010, 95, 252, -4, 3, 'E295'],
  ['4ca2d9', 'EIN634', 50.9001, 4.5402, 300, 72, 245, -3.4, 4, 'A320'],
  // A cargo heavy lining up, aircraft taxiing.
  ['3c6dc2', 'BCS217', 50.9082, 4.5048, 0, 12, 245, 0, 6, 'A306'],
  ['44a7e8', 'BEL2SW', 50.9041, 4.4952, 0, 8, 65, 0, 4, 'A320'],
  ['4b1a3c', 'SAB52', 50.8987, 4.4801, 0, 5, 155, 0, 3, 'A332'],
  // Overflights at cruise level.
  ['4007f3', 'EZY45HR', 50.7845, 4.2011, 11280, 228, 112, 0, 4, 'A320'],
  ['a8c4e1', 'UAL951', 51.0612, 4.3902, 10970, 241, 291, 0, 6, 'B772'],
  ['471f88', 'WZZ3071', 50.9902, 4.7811, 9450, 214, 81, 6, 4, 'A21N'],
  // A light aircraft and a helicopter.
  ['44e0a2', 'OOVAL', 50.7562, 4.5913, 610, 48, 302, 0, 2, 'C172'],
  ['44c3b0', 'OOHSA', 50.8458, 4.3667, 300, 52, 14, 0, 8, null],
]

export const SAMPLE_AIRCRAFT: readonly Aircraft[] = ROWS.map(
  ([
    icao24,
    callsign,
    lat,
    lon,
    altitudeM,
    velocityMs,
    trackDeg,
    verticalRateMs,
    category,
    typeCode,
  ]) => ({
    icao24,
    callsign,
    lat,
    lon,
    altitudeM,
    onGround: altitudeM === 0,
    velocityMs,
    trackDeg,
    verticalRateMs,
    category,
    typeCode,
  }),
)
