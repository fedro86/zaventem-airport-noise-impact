// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WindNow from '@/patterns/WindNow.vue'
import type { CurrentWind } from '@/domain/weather'

const wind = (over: Partial<CurrentWind> = {}): CurrentWind => ({
  time: '2026-12-16T14:45',
  directionDeg: 240,
  speedKt: 14.4,
  gustKt: 25.6,
  weatherCode: 61,
  ...over,
})

describe('WindNow', () => {
  it('shows direction, speed, gust, sky and observation time', () => {
    const text = mount(WindNow, { props: { wind: wind() } }).text()
    expect(text).toContain('240° WSW')
    expect(text).toContain('14')
    expect(text).toContain('26')
    expect(text).toContain('Light rain')
    expect(text).toContain('14:45')
  })

  it('gives the runway hint and the area its departures fly over', () => {
    const west = mount(WindNow, { props: { wind: wind() } })
    expect(west.find('[aria-label="Runway 25"]').exists()).toBe(true)
    expect(west.text()).toContain('Departures toward Brussels')
    const east = mount(WindNow, { props: { wind: wind({ directionDeg: 70, speedKt: 10 }) } })
    expect(east.find('[aria-label="Runway 07"]').exists()).toBe(true)
    expect(east.text()).toContain('eastern Flemish belt')
  })

  it('says calm under 3 kt', () => {
    const text = mount(WindNow, { props: { wind: wind({ directionDeg: 70, speedKt: 2 }) } }).text()
    expect(text).toContain('Under 3 kt')
  })

  it('handles a partial report without a hint', () => {
    const wrapper = mount(WindNow, {
      props: { wind: wind({ directionDeg: null, gustKt: null, weatherCode: null }) },
    })
    expect(wrapper.text()).toContain('Direction not reported')
    expect(wrapper.text()).toContain('Sky not reported')
    expect(wrapper.text()).toContain('No runway hint')
    expect(wrapper.find('.wind-compass__needle').exists()).toBe(false)
  })
})
