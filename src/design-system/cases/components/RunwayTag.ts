import RunwayTag from '@/components/RunwayTag.vue'
import { defineCases } from '../../cases'

export default defineCases(RunwayTag, {
  description:
    'A runway as an airfield location sign (amber on black), optionally with the area its departures fly over.',
  cases: [
    { name: '25 with area', props: { runway: '25', withArea: true } },
    { name: '07 with area', props: { runway: '07', withArea: true } },
    { name: '01', props: { runway: '01' } },
    { name: '19, small', props: { runway: '19', size: 'sm' } },
  ],
})
