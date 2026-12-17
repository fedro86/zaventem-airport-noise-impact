import RunwayTag from '@/components/RunwayTag.vue'
import { defineCases } from '../../cases'

export default defineCases(RunwayTag, {
  description:
    'A runway end painted as on its threshold: piano keys and the designator, white on asphalt. `sm` sits in a table row.',
  cases: [
    { name: '25', props: { runway: '25' } },
    { name: '07', props: { runway: '07' } },
    { name: '01', props: { runway: '01' } },
    { name: '19, small', props: { runway: '19', size: 'sm' } },
  ],
})
