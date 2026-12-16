/**
 * WindCompass on the board: the wind directions that move the runway hint, and the unknown case.
 */
import WindCompass from '@/components/WindCompass.vue'
import { defineCases } from '../../cases'

export default defineCases(WindCompass, {
  description:
    "A compass rose with EBBR's runways through its centre; the needle points to where the wind comes from, the hinted runway pair is drawn lighter.",
  cases: [
    {
      name: 'south-westerly, runway 25',
      props: { directionDeg: 230, speedKt: 14, activeRunway: '25' },
    },
    { name: 'easterly, runway 07', props: { directionDeg: 70, speedKt: 9, activeRunway: '07' } },
    {
      name: 'northerly, cross runway',
      props: { directionDeg: 10, speedKt: 20, activeRunway: '01' },
    },
    { name: 'direction unknown', props: { directionDeg: null } },
  ],
})
