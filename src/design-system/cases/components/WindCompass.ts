import WindCompass from '@/components/WindCompass.vue'
import { defineCases } from '../../cases'

export default defineCases(WindCompass, {
  description:
    "A compass over EBBR's runway strips; the needle points to where the wind comes from. No direction, no needle.",
  cases: [
    { name: 'westerly (240°)', props: { directionDeg: 240 } },
    { name: 'north-easterly (50°)', props: { directionDeg: 50 } },
    { name: 'unknown', props: { directionDeg: null } },
    { name: 'small', props: { directionDeg: 200, size: 'sm' } },
  ],
})
