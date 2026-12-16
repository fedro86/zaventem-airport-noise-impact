// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TrafficStatus from '@/patterns/TrafficStatus.vue'

describe('TrafficStatus', () => {
  it('shows live traffic and emits polling and refresh', async () => {
    const wrapper = mount(TrafficStatus, {
      props: { source: 'live', count: 12, updated: '14:32:10' },
    })
    expect(wrapper.text()).toContain('Live, OpenSky')
    expect(wrapper.text()).toContain('12 aircraft')
    expect(wrapper.text()).toContain('14:32:10')
    await wrapper.get('[role="switch"]').trigger('click')
    expect(wrapper.emitted('update:polling')).toEqual([[true]])
    await wrapper.get('button:not([role="switch"])').trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('says plainly when OpenSky is unreachable', () => {
    const text = mount(TrafficStatus, {
      props: {
        source: 'sample',
        reason: 'unreachable',
        detail: 'Can’t reach the server.',
        count: 17,
      },
    }).text()
    expect(text).toContain('OpenSky can’t be reached')
    expect(text).toContain('Can’t reach the server.')
    expect(text).toContain('bundled sample')
  })

  it('offers no polling for a forced sample', () => {
    const wrapper = mount(TrafficStatus, {
      props: { source: 'sample', reason: 'forced', count: 17 },
    })
    expect(wrapper.text()).toContain('?sample=1')
    expect(wrapper.find('[role="switch"]').exists()).toBe(false)
  })
})
