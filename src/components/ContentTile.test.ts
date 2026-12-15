// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ContentTile from './ContentTile.vue'

describe('ContentTile', () => {
  it('renders the state and size as classes, hidden from assistive tech', () => {
    const wrapper = mount(ContentTile, { props: { state: 'almost', size: 'sm' } })
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['content-tile--almost', 'content-tile--sm']),
    )
    expect(wrapper.attributes('aria-hidden')).toBe('true')
  })

  it('defaults to the medium size', () => {
    expect(mount(ContentTile, { props: { state: 'placed' } }).classes()).toContain(
      'content-tile--md',
    )
  })
})
