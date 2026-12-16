// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import NoiseTable from '@/patterns/NoiseTable.vue'
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import { CATEGORY_LEVELS, DEFAULT_DB, TYPE_LEVELS } from '@/domain/noiseLevels'

describe('NoiseTable', () => {
  const render = (seen: string[] = []) =>
    mount(NoiseTable, {
      props: { categories: CATEGORY_LEVELS, types: TYPE_LEVELS, seen, defaultDb: DEFAULT_DB },
    })

  it('lists every category and type with its placeholder level, said to be no measurement', () => {
    const wrapper = render()
    expect(wrapper.findAll('tbody tr')).toHaveLength(CATEGORY_LEVELS.length + TYPE_LEVELS.length)
    expect(wrapper.text()).toContain('not measurements')
    expect(wrapper.text()).toContain(`${DEFAULT_DB} dB(A)`)
    expect(wrapper.text()).toContain('B77W')
  })

  it('marks the rows of aircraft on the map', () => {
    expect(render().text()).not.toContain('on the map')
    expect(render(['A320', '6']).findAll('.noise-table__mark')).toHaveLength(2)
  })
})

describe('NoiseLegend', () => {
  it('says the field is relative, not a regulatory contour', () => {
    const wrapper = mount(NoiseLegend)
    expect(wrapper.text()).toContain('Not a regulatory contour')
    expect(wrapper.get('.noise-legend__ramp').attributes('style')).toContain('linear-gradient')
  })

  it('keeps only the ramp when compact', () => {
    expect(mount(NoiseLegend, { props: { compact: true } }).text()).not.toContain('regulatory')
  })
})
