/** Sample weather for the board's cases: built from the domain's types and constants. */
import { CALM_KT } from '@/domain/runwayHint'
import type { CurrentWind, DayForecast } from '@/domain/weather'

export const westerly: CurrentWind = {
  time: '2026-12-17T14:15',
  fromDeg: 240,
  speedKt: 14,
  gustKt: 26,
  weatherCode: 3,
}

export const easterly: CurrentWind = {
  time: '2026-12-17T08:00',
  fromDeg: 70,
  speedKt: 11,
  gustKt: null,
  weatherCode: 0,
}

export const northerly: CurrentWind = {
  time: '2026-12-17T20:45',
  fromDeg: 350,
  speedKt: 9,
  gustKt: 15,
  weatherCode: 61,
}

export const calm: CurrentWind = {
  time: '2026-12-17T03:00',
  fromDeg: 120,
  speedKt: CALM_KT - 1,
  gustKt: null,
  weatherCode: 45,
}

export const threeDays: DayForecast[] = [
  {
    date: '2026-12-18',
    fromDeg: 230,
    speedKt: 16,
    gustKt: 31,
    weatherCode: 61,
    precipitationMm: 4.2,
  },
  { date: '2026-12-19', fromDeg: 75, speedKt: 9, gustKt: 15, weatherCode: 2, precipitationMm: 0 },
  {
    date: '2026-12-20',
    fromDeg: 5,
    speedKt: 12,
    gustKt: null,
    weatherCode: null,
    precipitationMm: null,
  },
]
