import ForecastStrips from '@/patterns/ForecastStrips.vue'
import { defineCases } from '../../cases'

export default defineCases(ForecastStrips, {
  description:
    'The next three local days, today excluded, as flight progress strips; the last box is the runway the day’s dominant wind would favour. Missing values say so instead of leaving a gap.',
  arrange: 'stack',
  cases: [
    {
      name: 'three days',
      props: {
        days: [
          {
            date: '2026-12-17',
            directionDeg: 195,
            speedKt: 13.6,
            gustKt: 23.5,
            weatherCode: 53,
            precipitationMm: 2.9,
          },
          {
            date: '2026-12-18',
            directionDeg: 250,
            speedKt: 18,
            gustKt: 33,
            weatherCode: 81,
            precipitationMm: 6.4,
          },
          {
            date: '2026-12-19',
            directionDeg: 70,
            speedKt: 9,
            gustKt: 15,
            weatherCode: 0,
            precipitationMm: 0,
          },
        ],
      },
    },
    {
      name: 'partial: one day without wind or rain',
      props: {
        days: [
          {
            date: '2026-12-17',
            directionDeg: 240,
            speedKt: 11,
            gustKt: null,
            weatherCode: 3,
            precipitationMm: null,
          },
          {
            date: '2026-12-18',
            directionDeg: null,
            speedKt: null,
            gustKt: null,
            weatherCode: null,
            precipitationMm: null,
          },
        ],
      },
    },
  ],
})
