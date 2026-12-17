import ForecastDays from '@/patterns/ForecastDays.vue'
import { day } from '../../mocks/noise'
import { defineCases } from '../../cases'

export default defineCases(ForecastDays, {
  description:
    'The next local days as a departures board: dominant wind and gust in knots, sky, precipitation, runway tag.',
  cases: [
    {
      name: 'three days',
      props: {
        days: [day('2026-12-18', 245, 14), day('2026-12-19', 60, 9), day('2026-12-20', 190, 11)],
      },
    },
    {
      name: 'partial day (no gust, sky, rain)',
      props: { days: [day('2026-12-18', 230, 6, true)] },
    },
  ],
})
