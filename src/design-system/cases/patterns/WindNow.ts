import WindNow from '@/patterns/WindNow.vue'
import { CALM_KT, MAX_TAILWIND_KT } from '@/domain/runway'
import { defineCases } from '../../cases'

const at = '2026-12-16T14:45'

export default defineCases(WindNow, {
  description:
    'The wind at EBBR now and the runway it favours, with the head- and tailwind on each runway behind the verdict. One case per reason the hint can give.',
  arrange: 'stack',
  cases: [
    {
      name: 'westerly: 25 into wind',
      props: { directionDeg: 240, speedKt: 14, gustKt: 26, weatherCode: 61, observedAt: at },
    },
    {
      name: 'light easterly: 07 gives more headwind',
      props: {
        directionDeg: 80,
        speedKt: MAX_TAILWIND_KT,
        gustKt: null,
        weatherCode: 1,
        observedAt: at,
      },
    },
    {
      name: 'strong easterly: tailwind on 25, runway 07',
      props: { directionDeg: 65, speedKt: 16, gustKt: 24, weatherCode: 3, observedAt: at },
    },
    {
      name: 'southerly: cross runway 19',
      props: { directionDeg: 193, speedKt: 13, gustKt: 22, weatherCode: 3, observedAt: at },
    },
    {
      name: 'calm: stays with 25',
      props: {
        directionDeg: 100,
        speedKt: CALM_KT - 1,
        gustKt: null,
        weatherCode: 45,
        observedAt: at,
      },
    },
  ],
})
