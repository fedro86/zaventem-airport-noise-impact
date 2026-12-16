/**
 * WindNow on the board: the winds that give each runway hint, calm, and a partial report.
 */
import WindNow from '@/patterns/WindNow.vue'
import { defineCases } from '../../cases'

const at = '2026-12-16T14:45'

export default defineCases(WindNow, {
  description:
    'The wind at EBBR now: compass needle to where it comes from, speed and gust in knots, sky, observation time, and the wind-only runway hint with the area its departures fly over.',
  cases: [
    {
      name: 'south-westerly: runway 25',
      props: { wind: { time: at, directionDeg: 230, speedKt: 14, gustKt: 26, weatherCode: 61 } },
    },
    {
      name: 'easterly: runway 07',
      props: { wind: { time: at, directionDeg: 75, speedKt: 9, gustKt: 15, weatherCode: 0 } },
    },
    {
      name: 'strong northerly: cross runway',
      props: { wind: { time: at, directionDeg: 10, speedKt: 21, gustKt: 33, weatherCode: 3 } },
    },
    {
      name: 'calm',
      props: { wind: { time: at, directionDeg: 90, speedKt: 2, gustKt: 4, weatherCode: 45 } },
    },
    {
      name: 'partial report',
      props: {
        wind: { time: at, directionDeg: null, speedKt: 8, gustKt: null, weatherCode: null },
      },
    },
  ],
})
