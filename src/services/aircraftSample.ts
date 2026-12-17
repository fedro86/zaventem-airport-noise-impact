/**
 * SAMPLE — a bundled snapshot of traffic around EBBR, shown when OpenSky can't be reached or
 * with `?sample=1`. Made up but plausible: departures off runway 25 climbing west over
 * Brussels, arrivals on the 25 approach from the east, aircraft on the ground at the airport,
 * overflights. It goes through the same noise path as live positions.
 */
import type { Aircraft } from '@/domain/traffic'

type Row = [
  id: string,
  callsign: string,
  type: string,
  category: number,
  lat: number,
  lon: number,
  altM: number,
  headingDeg: number,
  speedMps: number,
]

const ROWS: Row[] = [
  // On the ground at the airport.
  ['44a832', 'BEL3PG', 'A320', 4, 50.9008, 4.4851, 0, 245, 8],
  ['44ce55', 'TUI2KM', 'B738', 4, 50.8987, 4.4925, 0, 0, 0],
  ['4ca7b3', 'RYR8QK', 'B38M', 4, 50.9041, 4.472, 0, 0, 0],
  ['3c66b2', 'DLH4WT', 'CRJ9', 3, 50.8962, 4.479, 0, 65, 6],
  // Departures off 25, climbing west and turning over Brussels.
  ['44a9b1', 'BEL7MZ', 'A20N', 4, 50.8889, 4.4475, 250, 245, 80],
  ['4b1814', 'SWR79E', 'A21N', 4, 50.8752, 4.4032, 620, 244, 88],
  ['44d1e6', 'BCS6KE', 'B763', 5, 50.8611, 4.3584, 1100, 240, 104],
  ['44a7e2', 'BEL4LN', 'E195', 4, 50.8318, 4.298, 1750, 220, 118],
  ['3986e4', 'AFR17BX', 'A319', 4, 50.7995, 4.2511, 2600, 205, 135],
  ['4ca4ed', 'EIN3HD', 'A320', 4, 50.9172, 4.3168, 2100, 290, 128],
  // A heavy freighter on the long climb.
  ['44c1a2', 'ABR802', 'B744', 6, 50.8708, 4.381, 900, 245, 95],
  // Arrivals on the 25 approach, from the east over the Flemish belt.
  ['44a6f9', 'BEL6CW', 'A320', 4, 50.9161, 4.5502, 330, 245, 72],
  ['4ca9f3', 'EIN612', 'A20N', 4, 50.9307, 4.6194, 650, 245, 75],
  ['3c4b2f', 'EWG9KH', 'A319', 4, 50.9478, 4.6981, 980, 245, 82],
  ['4b17e1', 'SWR3K', 'B77W', 6, 50.9663, 4.7838, 1350, 248, 95],
  ['44d0b7', 'QTR8KL', 'A359', 6, 50.9902, 4.882, 1800, 252, 110],
  // Overflights and traffic in the window.
  ['400f62', 'BAW39P', 'A21N', 4, 51.0835, 4.205, 10970, 110, 230],
  ['3c6dd2', 'DLH7AP', 'A333', 6, 50.7212, 4.6604, 11280, 280, 240],
  ['4ca1d3', 'RYR21MA', 'B738', 4, 51.042, 4.81, 7800, 315, 200],
  ['44b032', 'OOHSN', 'C172', 2, 50.96, 4.15, 700, 90, 50],
  ['44c3e5', 'NOH42', 'EC35', 8, 50.842, 4.365, 300, 30, 55],
  ['48543a', 'KLM5BP', 'E190', 3, 51.11, 4.5, 5200, 20, 170],
]

export const SAMPLE_AIRCRAFT: readonly Aircraft[] = ROWS.map(
  ([id, callsign, typeCode, category, lat, lon, altitudeM, headingDeg, speedMps]) => ({
    id,
    callsign,
    lat,
    lon,
    altitudeM,
    onGround: altitudeM === 0,
    speedMps,
    headingDeg,
    category,
    typeCode,
  }),
)
