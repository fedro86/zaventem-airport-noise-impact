// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TrafficPanel from '@/patterns/TrafficPanel.vue'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleAircraft'

describe('TrafficPanel', () => {
  it('renders loading skeletons when loading with no aircraft', () => {
    const wrapper = mount(TrafficPanel, {
      props: {
        status: 'loading',
        source: 'live',
        aircraft: [],
        pollingEnabled: false,
      },
    })
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
  })

  it('renders empty state when airspace has zero aircraft and emits useSample', async () => {
    const wrapper = mount(TrafficPanel, {
      props: {
        status: 'empty',
        source: 'live',
        aircraft: [],
        pollingEnabled: false,
      },
    })
    expect(wrapper.text()).toContain('No aircraft in study window')
    const btn = wrapper.findAll('button').find((b) => b.text().includes('Load sample tracks'))!
    await btn.trigger('click')
    expect(wrapper.emitted('useSample')).toHaveLength(1)
  })

  it('renders fallback warning banner, aircraft list, selection, and placeholder dB(A) table', async () => {
    const wrapper = mount(TrafficPanel, {
      props: {
        status: 'ready',
        source: 'sample',
        aircraft: SAMPLE_AIRCRAFT.slice(0, 3),
        pollingEnabled: false,
        errorMessage: 'OpenSky rate limit reached (HTTP 429).',
      },
    })

    expect(wrapper.text()).toContain('OpenSky unreachable — showing sample')
    expect(wrapper.text()).toContain('HTTP 429')
    expect(wrapper.text()).toContain('BEL214')
    expect(wrapper.text()).toContain('not acoustic measurements')
    expect(wrapper.text()).toContain('not a regulatory noise contour')

    // Click an aircraft row to select it
    const firstRow = wrapper.get('.traffic-panel__row')
    await firstRow.trigger('click')
    expect(wrapper.emitted('selectAircraft')?.[0]?.[0]).toBeTruthy()

    // Expand placeholder dB(A) lookup table
    const toggle = wrapper.get('.traffic-panel__model-toggle')
    expect(wrapper.find('table').exists()).toBe(false)
    await toggle.trigger('click')
    expect(wrapper.find('table').exists()).toBe(true)
    expect(wrapper.text()).toContain('Cat 6')
  })

  it('disables polling switch and hides live fetch when sample is forced via ?sample=1', () => {
    const wrapper = mount(TrafficPanel, {
      props: {
        status: 'ready',
        source: 'sample',
        aircraft: SAMPLE_AIRCRAFT.slice(0, 2),
        pollingEnabled: false,
        forcedSample: true,
      },
    })
    expect(wrapper.text()).toContain('Forced sample via ?sample=1')
    expect(wrapper.findAll('button').some((b) => b.text().includes('Fetch live'))).toBe(false)
  })
})
