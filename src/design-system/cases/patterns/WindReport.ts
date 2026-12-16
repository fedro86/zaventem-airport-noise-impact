/**
 * WindReport on the board: one case per hint reason, and a partial answer.
 */
import WindReport from '@/patterns/WindReport.vue'
import { CALM_KT, MAX_TAILWIND_KT } from '@/domain/runwayHint'
import { defineCases } from '../../cases'

const time = '2026-12-17T14:15'

export default defineCases(WindReport, {
  description:
    'The wind now: compass, direction, speed, gust, sky, observation time, then the runway hint with the headwind on each runway and the rule that decided it.',
  arrange: 'stack',
  cases: [
    {
      name: 'westerly: 25 kept',
      props: { wind: { time, directionDeg: 236, speedKt: 14, gustKt: 24, weatherCode: 3 } },
    },
    {
      name: 'calm: stays with 25',
      props: {
        wind: { time, directionDeg: 90, speedKt: CALM_KT - 1, gustKt: null, weatherCode: 0 },
      },
    },
    {
      name: 'easterly: 07',
      props: {
        wind: { time, directionDeg: 70, speedKt: MAX_TAILWIND_KT + 7, gustKt: 18, weatherCode: 1 },
      },
    },
    {
      name: 'southerly: 19 for more headwind',
      props: { wind: { time, directionDeg: 190, speedKt: 18, gustKt: 30, weatherCode: 61 } },
    },
    {
      name: 'partial answer: no speed, no hint',
      props: { wind: { time, directionDeg: 250, speedKt: null, gustKt: null, weatherCode: null } },
    },
  ],
})
