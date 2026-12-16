// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ForecastDays from '@/patterns/ForecastDays.vue'

describe('ForecastDays', () => {
  it('shows one line per day with wind, gust, sky, rain and runway tag', () => {
    const wrapper = mount(ForecastDays, {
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
            weatherCode: 0,
            precipitationMm: 0,
          },
        ],
      },
    })
    const days = wrapper.findAll('li')
    expect(days).toHaveLength(2)
    expect(days[0]!.text()).toContain('Thu 17 Dec')
    expect(days[0]!.text()).toContain('WSW 15 kt')
    expect(days[0]!.text()).toContain('gust 27')
    expect(days[0]!.text()).toContain('Light rain')
    expect(days[0]!.text()).toContain('2.4 mm')
    expect(days[0]!.find('[aria-label="Runway 25"]').exists()).toBe(true)
    expect(days[1]!.find('[aria-label="Runway 07"]').exists()).toBe(true)
  })

  it('marks unknown values and gives no tag without wind', () => {
    const text = mount(ForecastDays, {
      props: {
        days: [
          {
            date: '2026-12-17',
            directionDeg: null,
            speedKt: null,
            gustKt: null,
            weatherCode: null,
            precipitationMm: null,
          },
        ],
      },
    }).text()
    expect(text).toContain('no hint')
    expect(text).toContain('– mm')
  })
})
