// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TrafficPanel from '@/patterns/TrafficPanel.vue'

const rows = [{ id: 'a', callsign: 'BEL3TR', altitude: '442 m', db: 84, basis: 'A320' }]

describe('TrafficPanel', () => {
  it('shows live data: badge, count, time and the loudest aircraft', () => {
    const wrapper = mount(TrafficPanel, {
      props: { status: 'ready', source: 'live', count: 23, updatedAt: 1797372643, rows },
    })
    const text = wrapper.text()
    expect(text).toContain('Live · OpenSky')
    expect(text).toContain('23')
    expect(text).toMatch(/positions at \d\d:\d\d:\d\d/)
    expect(text).toContain('BEL3TR')
    expect(text).toContain('84')
    expect(text).toContain('Placeholder levels, not measurements')
  })

  it('says when the sample is shown, and why', () => {
    const wrapper = mount(TrafficPanel, {
      props: { status: 'ready', source: 'sample', notice: 'OpenSky could not be reached.' },
    })
    expect(wrapper.text()).toContain('Sample data')
    expect(wrapper.text()).toContain('OpenSky could not be reached.')
  })

  it('emits polling changes and refresh', async () => {
    const wrapper = mount(TrafficPanel, { props: { status: 'ready', source: 'live' } })
    await wrapper.get('button[role="switch"]').trigger('click')
    expect(wrapper.emitted('update:polling')).toEqual([[true]])
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Fetch now'))!
      .trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('disables polling when the sample is forced', () => {
    const wrapper = mount(TrafficPanel, {
      props: { status: 'ready', source: 'sample', pollingDisabled: true },
    })
    expect(wrapper.get('button[role="switch"]').attributes('disabled')).toBeDefined()
  })

  it('renders loading, empty and error states', () => {
    expect(
      mount(TrafficPanel, { props: { status: 'loading', source: null } })
        .get('section')
        .attributes('aria-busy'),
    ).toBe('true')
    expect(mount(TrafficPanel, { props: { status: 'empty', source: 'live' } }).text()).toContain(
      'No aircraft in the study window',
    )
    expect(
      mount(TrafficPanel, {
        props: { status: 'error', source: null, errorMessage: 'Bad JSON' },
      }).text(),
    ).toContain('Bad JSON')
  })
})
