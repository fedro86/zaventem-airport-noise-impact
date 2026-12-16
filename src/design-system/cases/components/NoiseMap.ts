/**
 * NoiseMap on the board: the real map, on the bundled sample and empty.
 */
import NoiseMap from '@/components/NoiseMap.vue'
import { SAMPLE_AIRCRAFT } from '@/domain/aircraftSample'
import { EBBR, MAP_ZOOM, REFERENCE_OUTLINES, STUDY_BOUNDS } from '@/domain/airport'
import { densityGrid, noiseSources, rampLevel } from '@/domain/noiseField'
import { defineCases } from '../../cases'

const grid = densityGrid(noiseSources(SAMPLE_AIRCRAFT), STUDY_BOUNDS, 160, 140)
const field = {
  cols: grid.cols,
  rows: grid.rows,
  levels: Array.from(grid.values, (v) => rampLevel(v, grid.max)),
}
const aircraft = SAMPLE_AIRCRAFT.map((plane) => ({
  id: plane.icao24,
  lat: plane.lat,
  lon: plane.lon,
  headingDeg: plane.headingDeg,
  onGround: plane.onGround,
  label: plane.callsign ?? plane.icao24,
}))
const base = {
  center: EBBR,
  zoom: MAP_ZOOM,
  bounds: STUDY_BOUNDS,
  airport: { lat: EBBR.lat, lon: EBBR.lon, label: EBBR.icao },
  outlines: REFERENCE_OUTLINES,
}

export default defineCases(NoiseMap, {
  description:
    'The Leaflet map: Esri gray canvas with labels above the data, the relative noise field (0–1 per cell, faint amber to dark red), dashed reference edges, EBBR and the aircraft. Emits tileError when a base tile fails.',
  arrange: 'stack',
  cases: [
    { name: 'sample traffic, dark', props: { ...base, aircraft, field, theme: 'dark' } },
    {
      name: 'no aircraft (no field)',
      props: { ...base, aircraft: [], field: null, theme: 'dark' },
    },
    { name: 'sample traffic, light', props: { ...base, aircraft, field, theme: 'light' } },
  ],
})
