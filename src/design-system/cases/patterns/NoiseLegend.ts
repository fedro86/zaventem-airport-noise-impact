/**
 * NoiseLegend on the board: with live traffic, with the sample, with no aircraft.
 */
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleTraffic'
import { defineCases } from '../../cases'

export default defineCases(NoiseLegend, {
  description:
    "The map's key, floated over the map: ramp from fainter to stronger, reference edges, aircraft, and the statement that the field is relative, not a regulatory contour.",
  cases: [
    { name: 'live traffic', props: { aircraftCount: 23, source: 'live' } },
    { name: 'bundled sample', props: { aircraftCount: SAMPLE_AIRCRAFT.length, source: 'sample' } },
    { name: 'no aircraft', props: { aircraftCount: 0, source: 'live' } },
  ],
})
