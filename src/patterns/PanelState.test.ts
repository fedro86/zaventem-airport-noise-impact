// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import PanelState from '@/patterns/PanelState.vue'

type Props = InstanceType<typeof PanelState>['$props']

const render = (props: Props, slots: Record<string, () => unknown> = {}) =>
  mount(PanelState, { props, slots })

describe('PanelState', () => {
  it('shows the content only when ready', () => {
    const slots = { default: () => h('p', 'Flights') }
    expect(render({ state: 'ready' }, slots).text()).toContain('Flights')
    for (const state of ['loading', 'error', 'empty'] as const)
      expect(render({ state }, slots).text()).not.toContain('Flights')
  })

  it('announces loading as a busy status', () => {
    const wrapper = render({ state: 'loading', loadingTitle: 'Loading flights' })
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
    expect(wrapper.get('[role="status"]').text()).toContain('Loading flights')
  })

  it('shows the empty words and emits action from its button', async () => {
    const wrapper = render({
      state: 'empty',
      emptyTitle: 'No flights',
      emptyDescription: 'Nothing landed today.',
      emptyActionLabel: 'Pick another day',
    })
    expect(wrapper.text()).toContain('No flights')
    expect(wrapper.text()).toContain('Nothing landed today.')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('action')).toHaveLength(1)
  })

  it('alerts on error and emits retry, unless retrying cannot help', async () => {
    const wrapper = render({ state: 'error', errorTitle: 'Can’t reach the server' })
    expect(wrapper.get('[role="alert"]').text()).toContain('Can’t reach the server')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)

    expect(render({ state: 'error', retryable: false }).find('button').exists()).toBe(false)
  })

  it('lets a slot replace the default look of a state', () => {
    const wrapper = render({ state: 'loading' }, { loading: () => h('div', 'skeleton') })
    expect(wrapper.text()).toContain('skeleton')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })

  it('keeps the content while refreshing, marked busy', () => {
    const slots = { default: () => h('p', 'Flights') }
    const wrapper = render({ state: 'ready', refreshing: true }, slots)
    expect(wrapper.text()).toContain('Flights')
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('[aria-label="Refreshing"]').exists()).toBe(true)
  })

  it('keeps the old content after a failed refresh, with a notice that retries', async () => {
    const slots = { default: () => h('p', 'Flights') }
    const wrapper = render({ state: 'ready', stale: true, staleTitle: 'Old flights' }, slots)
    expect(wrapper.text()).toContain('Flights')
    expect(wrapper.get('[role="status"]').text()).toContain('Old flights')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })
})
