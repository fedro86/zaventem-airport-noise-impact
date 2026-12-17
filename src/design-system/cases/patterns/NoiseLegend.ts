import NoiseLegend from '@/patterns/NoiseLegend.vue'
import { defineCases } from '../../cases'

export default defineCases(NoiseLegend, {
  description: 'The map legend: the noise ramp, the reference edges, and what the field is not.',
  cases: [
    { name: 'with aircraft', props: { aircraftCount: 22 } },
    { name: 'none', props: { aircraftCount: 0 } },
  ],
})
