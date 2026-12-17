import WindNeedle from '@/components/WindNeedle.vue'
import { defineCases } from '../../cases'

export default defineCases(WindNeedle, {
  description:
    'A compass dial whose needle points to where the wind comes from (240° points west-south-west). `sm` for table rows; no direction, no needle.',
  cases: [
    { name: 'from 240°', props: { fromDeg: 240 } },
    { name: 'from 70°', props: { fromDeg: 70 } },
    { name: 'unknown', props: { fromDeg: null } },
    { name: 'small, from 350°', props: { fromDeg: 350, size: 'sm' } },
  ],
})
