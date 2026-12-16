// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import RunwayMark from '@/components/RunwayMark.vue'
import WindCompass from '@/components/WindCompass.vue'

describe('RunwayMark', () => {
  it('names the runway for assistive tech and paints its number', () => {
    const wrapper = mount(RunwayMark, { props: { runway: '07', size: 'sm' } })
    expect(wrapper.attributes('aria-label')).toBe('Runway 07')
    expect(wrapper.text()).toBe('07')
    expect(wrapper.classes()).toContain('runway-mark--sm')
  })
})

describe('WindCompass', () => {
  it('turns the needle to where the wind comes from', () => {
    const wrapper = mount(WindCompass, { props: { directionDeg: 240, speedKt: 14 } })
    expect(wrapper.get('g[transform]').attributes('transform')).toBe('rotate(240 50 50)')
    expect(wrapper.attributes('aria-label')).toBe('Wind from 240 degrees, 14 knots')
  })

  it('hides the needle when the direction is unknown, and lights the hinted runway', () => {
    const wrapper = mount(WindCompass, { props: { directionDeg: null, activeRunway: '19' } })
    expect(wrapper.find('.wind-compass__needle').exists()).toBe(false)
    expect(wrapper.attributes('aria-label')).toBe('Wind direction unknown')
    expect(wrapper.findAll('.wind-compass__runway--active')).toHaveLength(1)
  })
})
