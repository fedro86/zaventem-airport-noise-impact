// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ThemePicker from './ThemePicker.vue'

describe('ThemePicker', () => {
  it('paints each miniature in its own theme and checks the current one', () => {
    const wrapper = mount(ThemePicker, { props: { modelValue: 'dark' } })
    expect(wrapper.findAll('.theme-picker__mini').map((m) => m.attributes('data-theme'))).toEqual([
      'light',
      'dark',
    ])
    const radios = wrapper.findAll<HTMLInputElement>('input[type="radio"]')
    expect(radios.map((r) => r.element.checked)).toEqual([false, true])
  })

  it('emits the chosen theme', async () => {
    const wrapper = mount(ThemePicker, { props: { modelValue: 'light' } })
    await wrapper.findAll('input[type="radio"]')[1]!.setValue(true)
    expect(wrapper.emitted('update:modelValue')).toEqual([['dark']])
  })
})
