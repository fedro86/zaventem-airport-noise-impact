/**
 * WindCompass on the board: the needle points to where the wind comes from.
 */
import WindCompass from '@/components/WindCompass.vue'
import { RUNWAYS } from '@/domain/airport'
import { defineCases } from '../../cases'

export default defineCases(WindCompass, {
  description:
    "A compass over EBBR's runway layout: numbers at the threshold you take off from, the hinted runway picked out, the needle pointing to where the wind comes from.",
  cases: [
    {
      name: 'south-westerly, 25 hinted',
      props: { directionDeg: 236, runways: RUNWAYS, activeRunway: '25' },
    },
    {
      name: 'easterly, 07 hinted',
      props: { directionDeg: 70, runways: RUNWAYS, activeRunway: '07' },
    },
    {
      name: 'northerly, 01 hinted',
      props: { directionDeg: 10, runways: RUNWAYS, activeRunway: '01' },
    },
    { name: 'direction unknown', props: { directionDeg: null, runways: RUNWAYS } },
  ],
})
