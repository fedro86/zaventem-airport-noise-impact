// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WindReport from '@/patterns/WindReport.vue'
import { CALM_KT } from '@/domain/runwayHint'

const time = '2026-12-17T14:15'

describe('WindReport', () => {
  it('shows the wind and the hint with its numbers', () => {
    const wrapper = mount(WindReport, {
      props: { wind: { time, directionDeg: 236, speedKt: 14.4, gustKt: 24, weatherCode: 3 } },
    })
    expect(wrapper.text()).toContain('236° SW')
    expect(wrapper.text()).toContain('14 kt')
    expect(wrapper.text()).toContain('24 kt')
    expect(wrapper.text()).toContain('Overcast')
    expect(wrapper.text()).toContain('14:15 local')
    expect(wrapper.get('[data-testid="runway-hint"]').text()).toContain('Runway 25 hinted')
    expect(wrapper.findAll('[aria-label="Headwind on each runway"] li')).toHaveLength(4)
  })

  it('says why when the wind is calm', () => {
    const wrapper = mount(WindReport, {
      props: {
        wind: { time, directionDeg: 70, speedKt: CALM_KT - 1, gustKt: null, weatherCode: 0 },
      },
    })
    expect(wrapper.text()).toContain(`under ${CALM_KT} kt`)
    expect(wrapper.text()).toContain('Runway 25 hinted')
  })

  it('moves to 07 on an easterly', () => {
    const wrapper = mount(WindReport, {
      props: { wind: { time, directionDeg: 70, speedKt: 12, gustKt: 18, weatherCode: 1 } },
    })
    expect(wrapper.text()).toContain('Runway 07 hinted')
    expect(wrapper.text()).toContain('eastern Flemish belt')
  })

  it('shows dashes and no hint for a partial answer', () => {
    const wrapper = mount(WindReport, {
      props: { wind: { time, directionDeg: 250, speedKt: null, gustKt: null, weatherCode: null } },
    })
    expect(wrapper.find('[data-testid="runway-hint"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('No runway hint')
    expect(wrapper.text()).toContain('—')
  })
})
