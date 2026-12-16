/**
 * Board mocks for the map: a small made-up fleet around EBBR run through the domain's field,
 * so the board shows the map the way the view feeds it (no services).
 */
import type { MapAircraft, MapField } from '@/components/NoiseMap.vue'
import { EBBR, STUDY_WINDOW } from '@/domain/airport'
import {
  FIELD_COLS,
  FIELD_ROWS,
  densityGrid,
  emitters,
  tone,
  type FieldAircraft,
} from '@/domain/field'

const fleet: (FieldAircraft & { id: string; callsign: string })[] = [
  {
    id: 'd1',
    callsign: 'BEL3DJ',
    lat: 50.892,
    lon: 4.444,
    altitudeM: 780,
    onGround: false,
    speedMps: 92,
    headingDeg: 245,
    verticalRateMps: 11,
    db: 84,
  },
  {
    id: 'd2',
    callsign: 'QTR8DV',
    lat: 50.84,
    lon: 4.16,
    altitudeM: 5600,
    onGround: false,
    speedMps: 180,
    headingDeg: 265,
    verticalRateMps: 8,
    db: 91,
  },
  {
    id: 'a1',
    callsign: 'UAE183',
    lat: 50.97,
    lon: 4.73,
    altitudeM: 1020,
    onGround: false,
    speedMps: 102,
    headingDeg: 245,
    verticalRateMps: -3.6,
    db: 91,
  },
  {
    id: 'g1',
    callsign: 'CLX7922',
    lat: 50.905,
    lon: 4.468,
    altitudeM: 0,
    onGround: true,
    speedMps: 0,
    headingDeg: 245,
    verticalRateMps: null,
    db: 94,
  },
  {
    id: 'o1',
    callsign: 'KLM1857',
    lat: 51.05,
    lon: 4.1,
    altitudeM: 11280,
    onGround: false,
    speedMps: 230,
    headingDeg: 120,
    verticalRateMps: 0,
    db: 85,
  },
]

function fieldOf(aircraft: FieldAircraft[]): MapField {
  const grid = densityGrid(aircraft.flatMap(emitters), STUDY_WINDOW, FIELD_COLS, FIELD_ROWS)
  return { bounds: STUDY_WINDOW, cols: grid.cols, rows: grid.rows, tones: grid.values.map(tone) }
}

export const mapField = fieldOf(fleet)

export const mapAircraft: MapAircraft[] = fleet.map((a) => ({
  id: a.id,
  lat: a.lat,
  lon: a.lon,
  headingDeg: a.headingDeg,
  onGround: a.onGround,
  label: `${a.callsign}\n${a.db} dB(A) placeholder`,
}))

export const mapAirport = { ...EBBR, name: 'Brussels Airport (EBBR)' }
