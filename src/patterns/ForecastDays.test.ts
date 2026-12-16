// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ForecastDays, { type ForecastDayRow } from '@/patterns/ForecastDays.vue'
import { skyFromCode } from '@/domain/weather'

const day = (overrides: Partial<ForecastDayRow> = {}): ForecastDayRow => ({
  date: '2026-12-17',
  directionDeg: 225,
  speedKt: 18.4,
  gustKt: 33,
  sky: skyFromCode(61),
  precipitationMm: 6.25,
  runwayTag: '25',
  ...overrides,
})

describe('ForecastDays', () => {
  it('lists one row per day with wind, gust, sky, rain and runway', () => {
    const wrapper = mount(ForecastDays, {
      props: { days: [day(), day({ date: '2026-12-18', runwayTag: '01/19' })] },
    })
    const rows = wrapper.findAll('li')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('Thu 17 Dec')
    expect(rows[0]!.text()).toContain('SW 18 kt')
    expect(rows[0]!.text()).toContain('gust 33 kt')
    expect(rows[0]!.text()).toContain('Rain')
    expect(rows[0]!.text()).toContain('6.3 mm')
    expect(rows[0]!.text()).toContain('RWY 25')
    expect(rows[1]!.text()).toContain('RWY 01/19')
  })

  it('shows the gaps of a partial day plainly', () => {
    const text = mount(ForecastDays, {
      props: {
        days: [
          day({
            directionDeg: null,
            speedKt: null,
            gustKt: null,
            precipitationMm: null,
            sky: skyFromCode(null),
            runwayTag: null,
          }),
        ],
      },
    }).text()
    expect(text).toContain('Wind not reported')
    expect(text).toContain('Sky not reported')
    expect(text).toContain('no hint')
  })
})
