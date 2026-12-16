// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import NoiseLegend from '@/patterns/NoiseLegend.vue'

describe('NoiseLegend', () => {
  it('says the field is relative, not a contour or a measurement', () => {
    const text = mount(NoiseLegend, { props: { source: 'live', count: 3 } }).text()
    expect(text).toContain('not a regulatory contour')
    expect(text).toContain('not a measurement')
    expect(text).toContain('3 aircraft, live from OpenSky')
  })

  it('names the sample and the empty map', () => {
    expect(mount(NoiseLegend, { props: { source: 'sample', count: 20 } }).text()).toContain(
      'bundled sample, not live',
    )
    expect(mount(NoiseLegend, { props: { source: 'none', count: 0 } }).text()).toContain(
      'No aircraft on the map yet',
    )
  })
})
