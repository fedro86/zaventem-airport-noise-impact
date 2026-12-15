// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ContentMosaic, { type MosaicItem } from './ContentMosaic.vue'

const items: MosaicItem[] = [
  { id: 'a', title: 'Archive', status: 'archived' },
  { id: 'd', title: 'Draft one', status: 'draft' },
  { id: 'p', title: 'Live one', status: 'published' },
]

const tiles = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('.content-mosaic__tile')

describe('ContentMosaic', () => {
  it('lays out live, then draft, then archived, each named for assistive tech', () => {
    const wrapper = mount(ContentMosaic, { props: { items } })
    expect(tiles(wrapper).map((t) => t.attributes('aria-label'))).toEqual([
      'Live one, published',
      'Draft one, draft',
      'Archive, archived',
    ])
  })

  it('counts each status in the legend', () => {
    const wrapper = mount(ContentMosaic, { props: { items } })
    expect(wrapper.findAll('.content-mosaic__count').map((c) => c.text())).toEqual(['1', '1', '1'])
  })

  it('toggles the filter from the legend and dims the other tiles', async () => {
    const wrapper = mount(ContentMosaic, {
      props: {
        items,
        filter: null,
        'onUpdate:filter': (value: unknown) => wrapper.setProps({ filter: value as null }),
      },
    })
    const draftKey = wrapper.findAll('.content-mosaic__key')[1]!
    await draftKey.trigger('click')
    expect(wrapper.emitted('update:filter')?.[0]).toEqual(['draft'])
    expect(draftKey.attributes('aria-pressed')).toBe('true')
    expect(tiles(wrapper).filter((t) => t.classes('content-mosaic__tile--dim'))).toHaveLength(2)
    await draftKey.trigger('click')
    expect(wrapper.emitted('update:filter')?.[1]).toEqual([null])
  })

  it('names the pointed tile and emits open when one is chosen', async () => {
    const wrapper = mount(ContentMosaic, { props: { items } })
    await tiles(wrapper)[1]!.trigger('mouseenter')
    expect(wrapper.get('.content-mosaic__caption').text()).toContain('Draft one')
    await tiles(wrapper)[1]!.trigger('click')
    expect(wrapper.emitted('open')).toEqual([['d']])
  })
})
