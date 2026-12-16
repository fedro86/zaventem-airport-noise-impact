// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WindCompass from '@/components/WindCompass.vue'
import { RUNWAYS } from '@/domain/airport'

describe('WindCompass', () => {
  it('turns the needle to where the wind comes from', () => {
    const wrapper = mount(WindCompass, {
      props: { directionDeg: 236, runways: RUNWAYS, activeRunway: '25' },
    })
    expect(wrapper.get('.wind-compass__needle').attributes('transform')).toBe('rotate(236)')
    expect(wrapper.get('svg').attributes('aria-label')).toContain('from 236 degrees')
    expect(wrapper.get('.wind-compass__number--active').text()).toBe('25')
  })

  it('draws one strip per physical runway and no needle without direction', () => {
    const wrapper = mount(WindCompass, { props: { directionDeg: null, runways: RUNWAYS } })
    expect(wrapper.findAll('.wind-compass__strip')).toHaveLength(2)
    expect(wrapper.find('.wind-compass__needle').exists()).toBe(false)
  })
})
