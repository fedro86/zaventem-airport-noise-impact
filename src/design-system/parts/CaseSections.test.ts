// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import CaseSections from './CaseSections.vue'

describe('CaseSections', () => {
  it('renders each cases file as a section with one card per case', () => {
    const wrapper = mount(CaseSections, { props: { layer: 'patterns' } })
    const section = wrapper.find('[data-case-section="ThemePicker"]')
    expect(section.find('h2').text()).toBe('ThemePicker')
    expect(section.findAll('.ds-label').map((label) => label.text())).toEqual([
      'light selected',
      'dark selected',
    ])
  })

  it('logs events and writes `update:x` back, so a v-model case stays live', async () => {
    const wrapper = mount(CaseSections, { props: { layer: 'patterns' } })
    const section = wrapper.find('[data-case-section="ThemePicker"]')
    const firstCase = () => section.findAll('.case-sections__case')[0]!
    await firstCase().findAll('input[type="radio"]')[1]!.setValue(true)

    expect(section.find('.ds-event-log').text()).toBe('light selected: update:modelValue("dark")')
    const radios = firstCase().findAll<HTMLInputElement>('input[type="radio"]')
    expect(radios.map((radio) => radio.element.checked)).toEqual([false, true])
  })
})
