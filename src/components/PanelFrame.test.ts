// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PanelFrame, { type PanelStatus } from '@/components/PanelFrame.vue'

const mountFrame = (props: { status: PanelStatus } & Record<string, unknown>) =>
  mount(PanelFrame, {
    props: { title: 'Wind', ...props },
    slots: { default: '<p class="content">ready content</p>', footer: 'footnote' },
  })

describe('PanelFrame', () => {
  it('always renders the scaffold: a titled region and the footer', () => {
    for (const status of ['loading', 'error', 'empty', 'ready'] as const) {
      const wrapper = mountFrame({ status })
      expect(wrapper.get('section').attributes('aria-label')).toBe('Wind')
      expect(wrapper.get('h2').text()).toBe('Wind')
      expect(wrapper.text()).toContain('footnote')
      expect(wrapper.attributes('data-status')).toBe(status)
    }
  })

  it('shows skeletons and no content while loading', () => {
    const wrapper = mountFrame({ status: 'loading', loadingLines: 2 })
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.get('[role="status"]').text()).toContain('Loading Wind')
    expect(wrapper.find('.content').exists()).toBe(false)
  })

  it('shows the error in an alert, with a retry that emits', async () => {
    const wrapper = mountFrame({ status: 'error', errorMessage: 'HTTP 503' })
    const alert = wrapper.get('[role="alert"]')
    expect(alert.text()).toContain('Wind unavailable')
    expect(alert.text()).toContain('HTTP 503')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Try again')!
      .trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
    expect(wrapper.find('.content').exists()).toBe(false)
  })

  it('shows the empty message', () => {
    const wrapper = mountFrame({ status: 'empty', emptyMessage: 'No aircraft.' })
    expect(wrapper.text()).toContain('No aircraft.')
    expect(wrapper.find('.content').exists()).toBe(false)
  })

  it('shows the default slot when ready', () => {
    const wrapper = mountFrame({ status: 'ready' })
    expect(wrapper.get('.content').text()).toBe('ready content')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })
})
