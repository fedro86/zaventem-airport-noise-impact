// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { DropdownMenuItem } from '@nuxt/ui'
import UDropdownMenu from '@nuxt/ui/components/DropdownMenu.vue'
import UserMenu from '@/patterns/UserMenu.vue'

const user = { name: 'Ada Lovelace', email: 'ada@example.com' }
const actions = [
  [{ id: 'settings', label: 'Settings', icon: 'i-lucide-settings' }],
  [{ id: 'sign-out', label: 'Sign out', danger: true }],
]

const menuItems = (wrapper: ReturnType<typeof mount>) =>
  (wrapper.findComponent(UDropdownMenu).props() as { items: DropdownMenuItem[][] }).items

describe('UserMenu', () => {
  it('shows only the avatar by default, initials without a picture', () => {
    const wrapper = mount(UserMenu, { props: { user, actions } })
    expect(wrapper.get('button').attributes('aria-label')).toBe('Account: Ada Lovelace')
    expect(wrapper.text()).toContain('AL')
    expect(wrapper.find('.user-menu__name').exists()).toBe(false)
    expect(wrapper.find('.user-menu__chevron').exists()).toBe(false)
  })

  it('can show the name and the switcher chevron, for a sidebar', () => {
    const wrapper = mount(UserMenu, { props: { user, actions, showName: true } })
    expect(wrapper.get('.user-menu__name').text()).toBe('Ada Lovelace')
    expect(wrapper.find('.user-menu__chevron').exists()).toBe(true)
  })

  it('puts the account on top, then the action groups', () => {
    const items = menuItems(mount(UserMenu, { props: { user, actions } }))
    expect(items).toHaveLength(3)
    expect(items[0]![0]).toMatchObject({ type: 'label', label: 'Ada Lovelace' })
    expect(items[2]![0]).toMatchObject({ label: 'Sign out', color: 'error' })
  })

  it('emits the chosen action', () => {
    const wrapper = mount(UserMenu, { props: { user, actions } })
    menuItems(wrapper)[1]![0]!.onSelect!(new Event('select'))
    expect(wrapper.emitted('select')).toEqual([['settings']])
  })
})
