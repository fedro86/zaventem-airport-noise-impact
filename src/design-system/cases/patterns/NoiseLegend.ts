import NoiseLegend from '@/patterns/NoiseLegend.vue'
import { defineCases } from '../../cases'

export default defineCases(NoiseLegend, {
  description:
    'The legend over the map: the amber-to-dark-red ramp, what it is not (a contour, a measurement), and where the aircraft come from.',
  cases: [
    { name: 'live', props: { aircraftCount: 37, source: 'live' } },
    { name: 'sample', props: { aircraftCount: 22, source: 'sample' } },
    { name: 'one aircraft', props: { aircraftCount: 1, source: 'live' } },
    { name: 'waiting', props: { aircraftCount: 0, source: 'none' } },
  ],
})
