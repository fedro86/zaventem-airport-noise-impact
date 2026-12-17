// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AircraftList, { type AircraftRow } from '@/patterns/AircraftList.vue'

const rows: AircraftRow[] = Array.from({ length: 7 }, (_, i) => ({
  id: `id${i}`,
  callsign: i === 0 ? null : `CS${i}`,
  typeCode: i % 2 ? 'A320' : null,
  altitudeM: i * 300,
  onGround: i === 0,
  db: 80 + i,
  levelSource: i % 2 ? 'type' : 'category',
}))

describe('AircraftList', () => {
  it('lists the first strips and opens the rest on demand', async () => {
    const wrapper = mount(AircraftList, { props: { rows, source: 'live' } })
    expect(wrapper.findAll('li')).toHaveLength(5)
    expect(wrapper.text()).toContain('id0') // no callsign: the address
    expect(wrapper.text()).toContain('on ground')
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Show all 7'))!
      .trigger('click')
    expect(wrapper.findAll('li')).toHaveLength(7)
  })

  it('says where the aircraft come from', () => {
    expect(mount(AircraftList, { props: { rows, source: 'live' } }).text()).toContain(
      'Live, OpenSky',
    )
    const sample = mount(AircraftList, {
      props: { rows, source: 'sample', sampleReason: 'OpenSky couldn’t be reached.' },
    })
    expect(sample.text()).toContain('Bundled sample')
    expect(sample.text()).toContain('OpenSky couldn’t be reached.')
  })

  it('emits the polling switch and a new try', async () => {
    const wrapper = mount(AircraftList, { props: { rows, source: 'sample', sampleReason: 'x' } })
    await wrapper.get('[role="switch"]').trigger('click')
    expect(wrapper.emitted('update:polling')?.[0]).toEqual([true])
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Try OpenSky again'))!
      .trigger('click')
    expect(wrapper.emitted('live')).toHaveLength(1)
  })

  it('hides polling when the sample is forced', () => {
    const wrapper = mount(AircraftList, { props: { rows, source: 'sample', canPoll: false } })
    expect(wrapper.find('[role="switch"]').exists()).toBe(false)
  })
})
