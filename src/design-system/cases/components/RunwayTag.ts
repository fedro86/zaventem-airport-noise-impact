import RunwayTag from '@/components/RunwayTag.vue'
import { defineCases } from '../../cases'

export default defineCases(RunwayTag, {
  description:
    'The runway the wind favours, drawn as a mandatory runway sign. Large in the wind panel, small in the forecast strips; "no hint" when the wind is unknown.',
  cases: [
    { name: 'preferred, large', props: { runway: '25' } },
    { name: 'east, large', props: { runway: '07' } },
    { name: 'cross runway, small', props: { runway: '19', size: 'sm' } },
    { name: 'no hint', props: { runway: null, size: 'sm' } },
  ],
})
