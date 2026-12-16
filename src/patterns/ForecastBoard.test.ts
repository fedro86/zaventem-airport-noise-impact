// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ForecastBoard from '@/patterns/ForecastBoard.vue'

describe('ForecastBoard', () => {
  it('shows one row per day with its runway tag', () => {
    const wrapper = mount(ForecastBoard, {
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
        ],
      },
    })
    const rows = wrapper.findAll('li')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('Fri 18 Dec')
    expect(rows[0]!.text()).toContain('Rain')
    expect(rows[0]!.text()).toContain('16 kt, gust 29')
    expect(rows[0]!.text()).toContain('5.2 mm')
    expect(rows[0]!.get('.forecast-board__runway').text()).toBe('25')
    expect(rows[1]!.get('.forecast-board__runway').text()).toBe('07')
  })

  it('shows dashes for a partial day', () => {
    const wrapper = mount(ForecastBoard, {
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
    })
    expect(wrapper.get('.forecast-board__runway').text()).toBe('—')
    expect(wrapper.text()).toContain('gust —')
  })
})
