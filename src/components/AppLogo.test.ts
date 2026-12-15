// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AppLogo from '@/components/AppLogo.vue'

describe('AppLogo', () => {
  it('shows the wordmark and hides the decorative mark from screen readers', () => {
    const wrapper = mount(AppLogo)
    expect(wrapper.text()).toBe('almost a cms')
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
  })

  it('labels the mark when it stands alone', () => {
    const wrapper = mount(AppLogo, { props: { wordmark: false, size: 'lg' } })
    expect(wrapper.text()).toBe('')
    expect(wrapper.get('svg').attributes()).toMatchObject({
      role: 'img',
      'aria-label': 'almost a cms',
    })
    expect(wrapper.classes()).toContain('app-logo--lg')
  })
})
