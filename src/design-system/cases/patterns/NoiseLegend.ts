/**
 * NoiseLegend on the board: one case per traffic source.
 */
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import { SAMPLE_AIRCRAFT } from '@/domain/aircraftSample'
import { defineCases } from '../../cases'

export default defineCases(NoiseLegend, {
  description:
    "The map's key: the ramp, what the field is and is not, the dashed reference edges, and where the aircraft come from.",
  cases: [
    { name: 'live', props: { source: 'live', count: 37 } },
    { name: 'sample', props: { source: 'sample', count: SAMPLE_AIRCRAFT.length } },
    { name: 'nothing yet', props: { source: 'none', count: 0 } },
  ],
})
