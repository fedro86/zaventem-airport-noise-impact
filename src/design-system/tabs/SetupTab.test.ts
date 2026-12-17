// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import USlider from '@nuxt/ui/components/Slider.vue'
import SetupTab from './SetupTab.vue'

const TOKENS = {
  '--color-primary-500': '#4f46e5',
  '--color-secondary-500': '#0e7490',
  '--color-accent-500': '#f59e0b',
  '--color-success-500': '#16a34a',
  '--color-warning-500': '#d97706',
  '--color-danger-500': '#dc2626',
  '--text-md': '1rem',
  '--text-lg': '1.125rem',
  '--radius-md': '8px',
  '--space-4': '1rem',
  '--shadow-md': '0 4px 12px rgb(0 0 0 / 0.1)',
}

function mockServer() {
  const fetch = vi.fn(async (_url: string, init?: RequestInit) => {
    const body =
      init?.method === 'POST'
        ? { applied: Object.keys(JSON.parse(String(init.body)).tokens) }
        : { tokens: TOKENS, themes: { light: {}, dark: {} } }
    return new Response(JSON.stringify(body), { status: 200 })
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.querySelectorAll('style[data-design-setup-preview]').forEach((el) => el.remove())
})

/** Moves the corner-radius slider (the one that goes up to 20px). */
async function setRadius(wrapper: ReturnType<typeof mount>, value: number) {
  const slider = wrapper
    .findAllComponents(USlider)
    .find((s) => (s.props() as { max?: number }).max === 20)!
  slider.vm.$emit('update:modelValue', value)
  await flushPromises()
}

const preview = () => document.querySelector('style[data-design-setup-preview]')?.textContent ?? ''

describe('SetupTab', () => {
  it('starts from the current tokens with nothing to save', async () => {
    mockServer()
    const wrapper = mount(SetupTab)
    await flushPromises()
    expect(wrapper.get('input[name="color-primary"]').element).toHaveProperty('value', '#4f46e5')
    expect(wrapper.get('button[type="submit"]').attributes()).toHaveProperty('disabled')
  })

  it('previews a change live and saves only the touched group', async () => {
    const fetch = mockServer()
    const wrapper = mount(SetupTab)
    await flushPromises()

    await setRadius(wrapper, 12)
    expect(preview()).toContain('--radius-md: 12px;')
    // Scoped to the preview column: the controls keep the saved look.
    expect(preview()).toContain('.setup__preview {')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    const post = fetch.mock.calls.find(([, init]) => init?.method === 'POST')
    const sent = JSON.parse(String(post?.[1]?.body))
    expect(sent.themes).toEqual({ light: {}, dark: {} })
    expect(sent.tokens).toEqual({
      '--radius-sm': '6px',
      '--radius-md': '12px',
      '--radius-lg': '18px',
    })
    expect(wrapper.text()).toContain('Saved 3 tokens')
  })

  it('sends the label colors with a brand color change', async () => {
    const fetch = mockServer()
    const wrapper = mount(SetupTab)
    await flushPromises()

    const accent = wrapper.get('input[name="color-accent"]')
    await accent.setValue('#facc15')
    await accent.trigger('change')
    expect(preview()).toContain('--color-accent-500: #facc15;')

    await wrapper.get('form').trigger('submit')
    await flushPromises()
    const post = fetch.mock.calls.find(([, init]) => init?.method === 'POST')
    const sent = JSON.parse(String(post?.[1]?.body))
    expect(Object.keys(sent.tokens)).toHaveLength(11)
    expect(sent.themes.light['--color-on-accent']).toBe('var(--color-neutral-950)')
  })

  it('applies a font pairing, previews it and installs its web fonts on save', async () => {
    const fetch = mockServer()
    const wrapper = mount(SetupTab)
    await flushPromises()

    const pairing = wrapper.findAll('button').find((b) => b.text() === 'Fraunces + Inter')!
    await pairing.trigger('click')
    await flushPromises()
    expect(preview()).toContain("--font-heading: 'Fraunces Variable'")
    expect(wrapper.text()).toContain('Consumer apps, landing pages')
    // The preview loads the web fonts; production gets them from the installed packages.
    const links = [...document.querySelectorAll<HTMLLinkElement>('link[data-design-setup-font]')]
    expect(links.map((l) => l.href)).toContain(
      'https://cdn.jsdelivr.net/npm/@fontsource-variable/fraunces@5/index.css',
    )

    await wrapper.get('form').trigger('submit')
    await flushPromises()
    const post = fetch.mock.calls.find(([, init]) => init?.method === 'POST')
    const sent = JSON.parse(String(post?.[1]?.body))
    expect(sent.tokens['--weight-heading']).toBe('600')
    expect(sent.fonts).toEqual(['@fontsource-variable/fraunces', '@fontsource-variable/inter'])
    wrapper.unmount()
    expect(document.querySelector('link[data-design-setup-font]')).toBeNull()
  })

  it('removes the live preview when the tab closes', async () => {
    mockServer()
    const wrapper = mount(SetupTab)
    await flushPromises()
    await setRadius(wrapper, 2)
    expect(preview()).toContain('--radius-md: 2px;')
    wrapper.unmount()
    expect(preview()).toBe('')
  })
})
