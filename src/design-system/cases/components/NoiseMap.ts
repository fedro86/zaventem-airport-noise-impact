import NoiseMap from '@/components/NoiseMap.vue'
import { MAP_ZOOM, EBBR, REFERENCE_OUTLINES } from '@/domain/airport'
import { mapAircraft, mapAirport, mapField } from '../../mocks/noise'
import { defineCases } from '../../cases'

export default defineCases(NoiseMap, {
  description:
    'The Leaflet map on Esri’s gray canvas: the relative noise field (pale amber to dark red), the aircraft, EBBR, and Brussels and the airport belt as faint dashed edges. Emits `tileError` when a tile fails.',
  arrange: 'stack',
  cases: [
    {
      name: 'field and aircraft, dark',
      props: {
        center: EBBR,
        zoom: MAP_ZOOM - 1,
        airport: mapAirport,
        outlines: REFERENCE_OUTLINES,
        field: mapField,
        aircraft: mapAircraft,
        theme: 'dark',
      },
    },
    {
      name: 'no aircraft yet, light',
      props: {
        center: EBBR,
        zoom: MAP_ZOOM - 1,
        airport: mapAirport,
        outlines: REFERENCE_OUTLINES,
        theme: 'light',
      },
    },
  ],
})
