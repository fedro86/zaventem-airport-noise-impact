import WindCompass from '@/components/WindCompass.vue'
import { defineCases } from '../../cases'

export default defineCases(WindCompass, {
  description:
    "The wind over EBBR's runway layout: the red head points to where the wind comes from. Calm or unknown wind draws a ring instead of a needle; the small size sits in the forecast strips.",
  cases: [
    { name: 'westerly, 245°', props: { directionDeg: 245 } },
    { name: 'easterly, 65°', props: { directionDeg: 65 } },
    { name: 'southerly, 193°', props: { directionDeg: 193 } },
    { name: 'calm', props: { directionDeg: 120, calm: true } },
    { name: 'unknown', props: { directionDeg: null } },
    { name: 'small, in a strip', props: { directionDeg: 200, size: 'sm' } },
  ],
})
