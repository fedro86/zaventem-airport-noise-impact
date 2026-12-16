// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import NoiseTable from '@/patterns/NoiseTable.vue'
import { CATEGORY_LEVELS, TYPE_LEVELS } from '@/domain/noiseLevels'

describe('NoiseLegend', () => {
  it('says the field is relative, not a regulatory contour, and where traffic comes from', () => {
    const live = mount(NoiseLegend, { props: { aircraftCount: 9, source: 'live' } }).text()
    expect(live).toContain('Not a regulatory noise contour')
    expect(live).toContain('9 aircraft, live from OpenSky')
    const sample = mount(NoiseLegend, { props: { aircraftCount: 17, source: 'sample' } }).text()
    expect(sample).toContain('bundled sample')
  })
})

describe('NoiseTable', () => {
  it('lists every placeholder level and says they are not measurements', () => {
    const wrapper = mount(NoiseTable, {
      props: { categories: CATEGORY_LEVELS, types: TYPE_LEVELS },
    })
    expect(wrapper.text()).toContain('not measurements')
    expect(wrapper.findAll('tbody tr')).toHaveLength(CATEGORY_LEVELS.length + TYPE_LEVELS.length)
    expect(wrapper.text()).toContain('B744')
  })

  it('leaves out an empty table', () => {
    const wrapper = mount(NoiseTable, { props: { categories: CATEGORY_LEVELS, types: [] } })
    expect(wrapper.findAll('table')).toHaveLength(1)
  })
})
