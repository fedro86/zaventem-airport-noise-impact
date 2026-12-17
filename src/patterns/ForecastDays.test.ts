// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ForecastDays from '@/patterns/ForecastDays.vue'
import type { DayForecast } from '@/domain/weather'

const days: DayForecast[] = [
  {
    date: '2026-12-18',
    fromDeg: 230,
    speedKt: 16,
    gustKt: 31,
    weatherCode: 61,
    precipitationMm: 4.2,
  },
  {
    date: '2026-12-19',
    fromDeg: 75,
    speedKt: 9,
    gustKt: null,
    weatherCode: null,
    precipitationMm: null,
  },
]

describe('ForecastDays', () => {
  it('shows one row per day with its wind, sky, rain and runway tag', () => {
    const wrapper = mount(ForecastDays, { props: { days } })
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('Fri 18 Dec')
    expect(rows[0]!.text()).toContain('SW 16 kt')
    expect(rows[0]!.text()).toContain('gust 31')
    expect(rows[0]!.text()).toContain('4.2 mm')
    expect(rows[0]!.get('[aria-label^="Runway"]').attributes('aria-label')).toBe('Runway 25')
    expect(rows[1]!.get('[aria-label^="Runway"]').attributes('aria-label')).toBe('Runway 07')
  })

  it('shows dashes for what the answer lacks', () => {
    const row = mount(ForecastDays, { props: { days } }).findAll('tbody tr')[1]!
    expect(row.text()).toContain('gust —')
    expect(row.text()).toContain('— mm')
  })
})
