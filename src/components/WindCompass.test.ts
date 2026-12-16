// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WindCompass from '@/components/WindCompass.vue'

describe('WindCompass', () => {
  it('turns the needle toward where the wind comes from', () => {
    const wrapper = mount(WindCompass, { props: { directionDeg: 245, label: 'Wind from WSW' } })
    expect(wrapper.get('svg').attributes('aria-label')).toBe('Wind from WSW')
    expect(wrapper.get('g').attributes('transform')).toBe('rotate(245 50 50)')
  })

  it('draws a dot instead of a needle without a direction', () => {
    const wrapper = mount(WindCompass, { props: { directionDeg: null, label: 'Calm' } })
    expect(wrapper.find('g').exists()).toBe(false)
    expect(wrapper.find('.wind-compass__calm').exists()).toBe(true)
  })

  it('has a small size without the cardinal letters shown', () => {
    const wrapper = mount(WindCompass, { props: { directionDeg: 0, label: 'N', size: 'sm' } })
    expect(wrapper.classes()).toContain('wind-compass--sm')
  })
})
