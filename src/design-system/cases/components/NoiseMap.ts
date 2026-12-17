import NoiseMap from '@/components/NoiseMap.vue'
import { EBBR, MAP_ZOOM, REFERENCE_AREAS } from '@/domain/airport'
import { mapField, mapMarks } from '../../mocks/noise'
import { defineCases } from '../../cases'

export default defineCases(NoiseMap, {
  description:
    'The Leaflet map on the Esri gray canvas: dashed reference edges, the relative noise field (dark red to pale amber), aircraft marks and the airport. Emits tileerror when tiles fail.',
  arrange: 'stack',
  cases: [
    {
      name: 'field and aircraft',
      props: {
        center: EBBR,
        zoom: MAP_ZOOM,
        siteLabel: EBBR.code,
        marks: mapMarks,
        areas: REFERENCE_AREAS,
        field: mapField,
      },
    },
    {
      name: 'no aircraft (reference edges only)',
      props: { center: EBBR, zoom: MAP_ZOOM, siteLabel: EBBR.code, areas: REFERENCE_AREAS },
    },
  ],
})
