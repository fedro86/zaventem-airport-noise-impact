// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import LayerStack, { type Layer } from '@/components/LayerStack.vue'

const layers: Layer[] = [
  { id: 'base', name: 'Base', role: 'Bottom', tone: 'base' },
  { id: 'top', name: 'Top', role: 'Top', tone: 'ink' },
]

describe('LayerStack', () => {
  it('lists the layers top first, one slab (edge and face) each', () => {
    const wrapper = mount(LayerStack, { props: { layers } })
    expect(wrapper.findAll('.layer-stack__name').map((n) => n.text())).toEqual(['Top', 'Base'])
    expect(wrapper.findAll('.layer-stack__slab--face')).toHaveLength(2)
    expect(wrapper.findAll('.layer-stack__slab--edge')).toHaveLength(2)
  })

  it('lifts the slab of the pointed or focused row and emits highlight', async () => {
    const wrapper = mount(LayerStack, { props: { layers } })
    const row = wrapper.findAll('.layer-stack__row')[1]!
    await row.trigger('focus')
    expect(wrapper.findAll('.layer-stack__slab--active')).toHaveLength(2)
    await row.trigger('blur')
    expect(wrapper.find('.layer-stack__slab--active').exists()).toBe(false)
    expect(wrapper.emitted('highlight')).toEqual([['base'], [null]])
  })

  it('can skip the settling animation', () => {
    const wrapper = mount(LayerStack, { props: { layers, animated: false } })
    expect(wrapper.classes()).not.toContain('layer-stack--animated')
  })
})
