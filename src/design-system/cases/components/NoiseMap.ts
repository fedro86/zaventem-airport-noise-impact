import NoiseMap from '@/components/NoiseMap.vue'
import {
  AIRPORT,
  AIRPORT_BELT_OUTLINE,
  BRUSSELS_REGION_OUTLINE,
  MAP_ZOOM,
  STUDY_WINDOW,
} from '@/domain/airport'
import { FIELD_COLS, FIELD_ROWS, trafficField } from '@/domain/noise'
import { SAMPLE_TRAFFIC } from '@/domain/sampleTraffic'
import { defineCases } from '../../cases'

const base = {
  center: AIRPORT.position,
  zoom: MAP_ZOOM,
  airportName: `${AIRPORT.name} (${AIRPORT.icao})`,
  outlines: [
    { name: 'Brussels-Capital Region', points: BRUSSELS_REGION_OUTLINE },
    { name: 'Flemish airport belt', points: AIRPORT_BELT_OUTLINE },
  ],
}

export default defineCases(NoiseMap, {
  description:
    'The Leaflet map: dark gray canvas, labels above the data, dashed reference edges, the noise field and the aircraft along their track. Emits `tileerror`.',
  arrange: 'stack',
  cases: [
    {
      name: 'sample traffic',
      props: {
        ...base,
        aircraft: SAMPLE_TRAFFIC,
        field: trafficField(SAMPLE_TRAFFIC, STUDY_WINDOW, FIELD_COLS, FIELD_ROWS),
      },
    },
    { name: 'empty sky', props: { ...base, aircraft: [], field: null } },
    {
      name: 'tiles off (as when they fail)',
      props: {
        ...base,
        tiles: false,
        aircraft: SAMPLE_TRAFFIC,
        field: trafficField(SAMPLE_TRAFFIC, STUDY_WINDOW, FIELD_COLS, FIELD_ROWS),
      },
    },
  ],
})
