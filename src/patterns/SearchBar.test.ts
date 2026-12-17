// @vitest-environment happy-dom
/**
 * Example pattern test: drive the real child components and assert on the pattern's contract
 * (v-model + emitted events), not on its internals.
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SearchBar from '@/patterns/SearchBar.vue'

describe('SearchBar', () => {
  it('updates v-model while typing', async () => {
    const wrapper = mount(SearchBar, { props: { modelValue: '' } })
    await wrapper.get('input').setValue('pricing')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['pricing'])
  })

  it('emits a trimmed search on submit', async () => {
    const wrapper = mount(SearchBar, { props: { modelValue: '  hero  ' } })
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('search')).toEqual([['hero']])
  })

  it('shows Clear only when there is a query, and clearing resets it', async () => {
    const empty = mount(SearchBar, { props: { modelValue: '' } })
    expect(empty.text()).not.toContain('Clear')

    const wrapper = mount(SearchBar, { props: { modelValue: 'hero' } })
    const clear = wrapper.findAll('button').find((b) => b.text() === 'Clear')
    expect(clear).toBeDefined()

    await clear!.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([''])
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('disables input and buttons', () => {
    const wrapper = mount(SearchBar, { props: { modelValue: 'x', disabled: true } })
    expect(wrapper.get('input').attributes()).toHaveProperty('disabled')
    for (const button of wrapper.findAll('button')) {
      expect(button.attributes()).toHaveProperty('disabled')
    }
  })
})
