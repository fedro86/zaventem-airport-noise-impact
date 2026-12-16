// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AppNav, { type NavItem } from '@/patterns/AppNav.vue'

const items: NavItem[] = [
  { id: 'home', label: 'Home', href: '/', icon: 'i-lucide-house', active: true },
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: 'i-lucide-layout-dashboard' },
]

const link = (wrapper: ReturnType<typeof mount>, href: string) => wrapper.get(`a[href="${href}"]`)

describe('AppNav', () => {
  it('renders one plain link per item', () => {
    const wrapper = mount(AppNav, { props: { items } })
    expect(wrapper.findAll('a').map((a) => a.attributes('href'))).toEqual(['/', '/dashboard'])
    expect(wrapper.text()).toContain('Dashboard')
  })

  it('marks only the active item as the current page', () => {
    const wrapper = mount(AppNav, { props: { items } })
    expect(link(wrapper, '/').attributes('aria-current')).toBe('page')
    expect(link(wrapper, '/dashboard').attributes('aria-current')).toBeUndefined()
  })

  it('emits navigate on a plain click and keeps modified clicks native', async () => {
    const wrapper = mount(AppNav, { props: { items } })
    await link(wrapper, '/dashboard').trigger('click')
    expect(wrapper.emitted('navigate')).toEqual([['dashboard']])

    await link(wrapper, '/dashboard').trigger('click', { metaKey: true })
    expect(wrapper.emitted('navigate')).toHaveLength(1)
  })

  it('lays out as a sidebar list by default and as a header bar on request', () => {
    const nav = (orientation?: 'vertical' | 'horizontal') =>
      mount(AppNav, { props: { items, orientation } }).get('nav')
    expect(nav().attributes('data-orientation')).toBe('vertical')
    expect(nav('horizontal').attributes('data-orientation')).toBe('horizontal')
  })
})
