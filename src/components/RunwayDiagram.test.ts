// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import RunwayDiagram from '@/components/RunwayDiagram.vue'

const active = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('.runway-diagram__strip--active').length

describe('RunwayDiagram', () => {
  it('lights both parallel runways for 25 and 07, the cross runway for 01 and 19', () => {
    for (const [id, count] of [
      ['25', 2],
      ['07', 2],
      ['01', 1],
      ['19', 1],
    ] as const) {
      const wrapper = mount(RunwayDiagram, { props: { active: id, label: `Runway ${id}` } })
      expect(active(wrapper)).toBe(count)
      expect(wrapper.find('.runway-diagram__arrow').exists()).toBe(true)
    }
  })

  it('draws them all alike without a hint', () => {
    const wrapper = mount(RunwayDiagram, { props: { active: null, label: 'No hint' } })
    expect(active(wrapper)).toBe(0)
    expect(wrapper.find('.runway-diagram__arrow').exists()).toBe(false)
    expect(wrapper.get('svg').attributes('aria-label')).toBe('No hint')
  })
})
