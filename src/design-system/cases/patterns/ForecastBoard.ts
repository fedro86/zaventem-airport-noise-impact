/**
 * ForecastBoard on the board: the next days as Open-Meteo sends them, and a partial day.
 */
import ForecastBoard from '@/patterns/ForecastBoard.vue'
import { defineCases } from '../../cases'

export default defineCases(ForecastBoard, {
  description:
    'The next local days, one row each like a departures board: day, sky, dominant wind with strongest speed and gust, precipitation, and the hinted runway.',
  arrange: 'stack',
  cases: [
    {
      name: 'three days',
      props: {
        days: [
          {
            date: '2026-12-18',
            directionDeg: 245,
            speedKt: 16,
            gustKt: 29,
            weatherCode: 61,
            precipitationMm: 5.2,
          },
          {
            date: '2026-12-19',
            directionDeg: 75,
            speedKt: 9,
            gustKt: 15,
            weatherCode: 2,
            precipitationMm: 0,
          },
          {
            date: '2026-12-20',
            directionDeg: 15,
            speedKt: 12,
            gustKt: 20,
            weatherCode: 45,
            precipitationMm: 0.3,
          },
        ],
      },
    },
    {
      name: 'partial day',
      props: {
        days: [
          {
            date: '2026-12-18',
            directionDeg: null,
            speedKt: 11,
            gustKt: null,
            weatherCode: null,
            precipitationMm: null,
          },
        ],
      },
    },
  ],
})
