/**
 * NoiseMap on the board: the bundled sample traffic through the real noise path, the map with
 * reference edges only, and the map with no field yet.
 */
import NoiseMap from '@/components/NoiseMap.vue'
import { EBBR, MAP_START_ZOOM, REFERENCE_AREAS, STUDY_WINDOW } from '@/domain/airport'
import { FIELD_GRID, aircraftSamples, densityField } from '@/domain/noiseField'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleTraffic'
import { defineCases } from '../../cases'

const sampleField = densityField(
  SAMPLE_AIRCRAFT.flatMap(aircraftSamples),
  STUDY_WINDOW,
  FIELD_GRID.cols,
  FIELD_GRID.rows,
)

export default defineCases(NoiseMap, {
  description:
    'Leaflet on the Esri dark gray canvas: the relative noise field (pale amber to dark red), the Brussels and airport-belt reference edges dashed, aircraft as arrows along their track.',
  arrange: 'stack',
  cases: [
    {
      name: 'sample traffic',
      props: {
        center: EBBR,
        zoom: MAP_START_ZOOM,
        field: sampleField,
        aircraft: SAMPLE_AIRCRAFT,
        references: REFERENCE_AREAS,
      },
    },
    {
      name: 'no aircraft: reference edges only',
      props: { center: EBBR, zoom: MAP_START_ZOOM - 1, field: null, references: REFERENCE_AREAS },
    },
  ],
})
