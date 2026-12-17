import ForecastDays from '@/patterns/ForecastDays.vue'
import { threeDays } from '../../mocks/weather'
import { defineCases } from '../../cases'

export default defineCases(ForecastDays, {
  description:
    'The next local days as departure-board rows: dominant wind, gust, sky, precipitation and the runway tag. The last day has no gust, sky nor precipitation.',
  cases: [
    { name: 'three days', props: { days: threeDays } },
    { name: 'one day (partial answer)', props: { days: threeDays.slice(0, 1) } },
  ],
})
