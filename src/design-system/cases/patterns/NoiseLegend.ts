import NoiseLegend from '@/patterns/NoiseLegend.vue'
import { defineCases } from '../../cases'

export default defineCases(NoiseLegend, {
  description:
    'What the colors and lines mean, and what they do not (relative, placeholder, not a contour). Names the traffic source when known.',
  cases: [
    { name: 'live', props: { source: 'live' } },
    { name: 'sample', props: { source: 'sample' } },
    { name: 'loading', props: { source: null } },
  ],
})
