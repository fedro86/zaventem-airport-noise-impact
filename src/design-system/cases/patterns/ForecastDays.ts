/**
 * ForecastDays on the board: three days whose winds give three different runway tags, a
 * partial day, and a single day.
 */
import ForecastDays from '@/patterns/ForecastDays.vue'
import { defineCases } from '../../cases'

export default defineCases(ForecastDays, {
  description:
    'The next three local days (not today): dominant wind with an arrow to where it comes from, gust, sky, precipitation and the wind-only runway tag.',
  cases: [
    {
      name: 'three days, three runways',
      props: {
        days: [
          {
            date: '2026-12-17',
            directionDeg: 240,
            speedKt: 15,
            gustKt: 27,
            weatherCode: 61,
            precipitationMm: 2.4,
          },
          {
            date: '2026-12-18',
            directionDeg: 70,
            speedKt: 9,
            gustKt: 16,
            weatherCode: 1,
            precipitationMm: 0,
          },
          {
            date: '2026-12-19',
            directionDeg: 185,
            speedKt: 22,
            gustKt: 38,
            weatherCode: 95,
            precipitationMm: 8.1,
          },
        ],
      },
    },
    {
      name: 'a partial day',
      props: {
        days: [
          {
            date: '2026-12-17',
            directionDeg: null,
            speedKt: 6,
            gustKt: null,
            weatherCode: null,
            precipitationMm: null,
          },
        ],
      },
    },
  ],
})
