/**
 * Board mocks for the noise dashboard: winds, days, aircraft rows and a small field, built from
 * domain/ values and rules (never services or stores).
 */
import { EBBR, STUDY_WINDOW } from '@/domain/airport'
import { densityGrid, kernelPoints } from '@/domain/noiseField'
import { noiseLevelDb } from '@/domain/noiseLevel'
import { runwayHint } from '@/domain/runwayHint'
import type { CurrentWind, DayForecast } from '@/domain/traffic'
import type { AircraftRow } from '@/patterns/AircraftList.vue'
import type { MapMark } from '@/components/NoiseMap.vue'

export const wind = (
  directionDeg: number,
  speedKt: number,
  gustKt: number | null = null,
): CurrentWind => ({
  time: '2026-12-17T14:15',
  directionDeg,
  speedKt,
  gustKt,
  sky: { kind: 'overcast', label: 'Overcast' },
  hint: runwayHint(directionDeg, speedKt),
})

export const day = (
  date: string,
  directionDeg: number,
  speedKt: number,
  partial = false,
): DayForecast => ({
  date,
  directionDeg,
  speedKt,
  gustKt: partial ? null : speedKt * 1.7,
  sky: partial ? null : { kind: 'rain', label: 'Rain' },
  precipitationMm: partial ? null : 3.4,
  hint: runwayHint(directionDeg, speedKt),
})

const planes = [
  {
    id: 'a1',
    callsign: 'BEL3PG',
    typeCode: 'A320',
    category: 4,
    lat: 50.889,
    lon: 4.448,
    altitudeM: 250,
    headingDeg: 245,
    speedMps: 80,
  },
  {
    id: 'a2',
    callsign: 'ABR802',
    typeCode: 'B744',
    category: 6,
    lat: 50.871,
    lon: 4.381,
    altitudeM: 900,
    headingDeg: 245,
    speedMps: 95,
  },
  {
    id: 'a3',
    callsign: 'BEL6CW',
    typeCode: 'A320',
    category: 4,
    lat: 50.916,
    lon: 4.55,
    altitudeM: 330,
    headingDeg: 245,
    speedMps: 72,
  },
  {
    id: 'a4',
    callsign: null,
    typeCode: null,
    category: 2,
    lat: 50.96,
    lon: 4.15,
    altitudeM: 700,
    headingDeg: 90,
    speedMps: 50,
  },
  {
    id: 'a5',
    callsign: 'RYR8QK',
    typeCode: 'B38M',
    category: 4,
    lat: EBBR.lat,
    lon: EBBR.lon,
    altitudeM: 0,
    headingDeg: null,
    speedMps: null,
  },
  {
    id: 'a6',
    callsign: 'DLH7AP',
    typeCode: null,
    category: 6,
    lat: 50.721,
    lon: 4.66,
    altitudeM: 11280,
    headingDeg: 280,
    speedMps: 240,
  },
]

export const aircraftRows: AircraftRow[] = planes.map((p) => {
  const level = noiseLevelDb(p)
  return {
    id: p.id,
    callsign: p.callsign,
    typeCode: p.typeCode,
    altitudeM: p.altitudeM,
    onGround: p.altitudeM === 0,
    db: level.db,
    levelSource: level.source,
  }
})

export const mapMarks: MapMark[] = planes.map((p) => ({
  id: p.id,
  lat: p.lat,
  lon: p.lon,
  onGround: p.altitudeM === 0,
  label: p.callsign ?? p.id,
}))

export const mapField = densityGrid(
  planes.flatMap((p) => kernelPoints({ ...p, db: noiseLevelDb(p).db })),
  STUDY_WINDOW,
  95,
  84,
)
