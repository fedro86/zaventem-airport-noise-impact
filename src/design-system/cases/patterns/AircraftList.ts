import AircraftList from '@/patterns/AircraftList.vue'
import { SAMPLE_TRAFFIC } from '@/domain/sampleTraffic'
import { defineCases } from '../../cases'

export default defineCases(AircraftList, {
  description:
    'The aircraft in the window, loudest contribution first, with the placeholder level and what it was read from (type, category, unknown).',
  cases: [
    { name: 'sample traffic', props: { aircraft: SAMPLE_TRAFFIC } },
    { name: 'a few', props: { aircraft: SAMPLE_TRAFFIC.slice(-6) } },
  ],
})
