// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TrafficStatus from '@/patterns/TrafficStatus.vue'

describe('TrafficStatus', () => {
  it('shows live traffic with its count and time, and emits update:polling', async () => {
    const wrapper = mount(TrafficStatus, {
      props: { source: 'live', count: 23, takenAt: '15:42:10', polling: false },
    })
    expect(wrapper.text()).toContain('Live, OpenSky')
    expect(wrapper.text()).toContain('23 aircraft')
    expect(wrapper.text()).toContain('15:42:10')
    expect(wrapper.text()).toContain('every 30 seconds')
    await wrapper.get('[role="switch"]').trigger('click')
    expect(wrapper.emitted('update:polling')).toEqual([[true]])
  })

  it('says when OpenSky cannot be reached and the sample is shown', () => {
    const wrapper = mount(TrafficStatus, {
      props: {
        source: 'sample',
        sampleReason: 'unreachable',
        failure: 'The server is slow to answer.',
        count: 1,
        polling: false,
      },
    })
    expect(wrapper.get('[role="status"]').text()).toContain('OpenSky can’t be reached')
    expect(wrapper.text()).toContain('The server is slow to answer.')
    expect(wrapper.text()).toContain('1 aircraft')
    expect(wrapper.text()).toContain('not live')
  })

  it('hides polling when the sample is forced', () => {
    const wrapper = mount(TrafficStatus, {
      props: { source: 'sample', sampleReason: 'forced', count: 14, polling: false },
    })
    expect(wrapper.text()).toContain('?sample=1')
    expect(wrapper.find('[role="switch"]').exists()).toBe(false)
  })
})
