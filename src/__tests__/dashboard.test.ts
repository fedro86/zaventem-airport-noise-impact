import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import ui from '@nuxt/ui/vue-plugin'
import Dashboard from '../components/Dashboard.vue'
import WindPanel from '../components/WindPanel.vue'
import { POLL_INTERVAL_MS, wantsSample } from '../composables/useAircraft'
import { jsonResponse, routeFetch, WEATHER_OK } from './helpers'

const NoiseMapStub = defineComponent({
  props: { aircraft: { type: Array, required: true } },
  setup: props => () => h('div', { 'data-testid': 'noise-map', 'data-count': props.aircraft.length })
})

function mountDashboard(forceSample = false) {
  const App = defineComponent({
    setup: () => () => h(Dashboard, { forceSample })
  })
  return mount(App, {
    attachTo: document.body,
    global: { plugins: [ui], stubs: { NoiseMap: NoiseMapStub } }
  })
}

const OPENSKY_OK = {
  time: 1797403200,
  states: [['44ce71', 'BEL3NZ  ', 'Belgium', 1, 2, 4.42, 50.9, 900, false, 85, 245, 11, null, 930, null, false, 0, 4]]
}

const panel = (w: ReturnType<typeof mount>, title: string) =>
  w.findAll('section').find(s => s.find('h2').text().toLowerCase() === title.toLowerCase())!

describe('Dashboard', () => {
  it('renders the scaffold with loading panels before data arrives', () => {
    routeFetch({
      'open-meteo': () => new Promise<Response>(() => {}),
      'opensky': () => new Promise<Response>(() => {})
    })
    const w = mountDashboard()
    expect(w.find('h1').text()).toBe('Zaventem aircraft noise')
    expect(w.find('[data-testid="noise-map"]').exists()).toBe(true)
    expect(panel(w, 'Aircraft').attributes('data-status')).toBe('loading')
    expect(panel(w, 'Wind at EBBR').attributes('data-status')).toBe('loading')
    expect(panel(w, 'Next three days').attributes('data-status')).toBe('loading')
    expect(w.text()).toMatch(/not a regulatory noise contour/i)
    expect(w.text()).toMatch(/not measurements/i)
    w.unmount()
  })

  it('shows ready weather and live aircraft', async () => {
    routeFetch({
      'open-meteo': () => jsonResponse(WEATHER_OK),
      'opensky': () => jsonResponse(OPENSKY_OK)
    })
    const w = mountDashboard()
    await flushPromises()
    expect(panel(w, 'Wind at EBBR').attributes('data-status')).toBe('ready')
    expect(w.find('[data-testid="wind-ready"]').text()).toMatch(/WSW 240° · 12 kt/)
    expect(w.find('[data-testid="compass-needle"]').attributes('transform')).toBe('rotate(240)')
    expect(w.findAll('[data-testid="forecast-day"]')).toHaveLength(3)
    expect(w.find('[data-testid="aircraft-source"]').text()).toMatch(/Live/)
    expect(w.find('[data-testid="noise-map"]').attributes('data-count')).toBe('1')
    w.unmount()
  })

  it('falls back to the sample when OpenSky fails, and keeps weather errors in their panels', async () => {
    routeFetch({
      'open-meteo': () => new Response('down', { status: 500 }),
      'opensky': () => { throw new TypeError('Failed to fetch') }
    })
    const w = mountDashboard()
    await flushPromises()
    expect(w.find('[data-testid="aircraft-notice"]').text()).toMatch(/OpenSky could not be reached.*bundled sample/)
    expect(w.find('[data-testid="aircraft-source"]').text()).toMatch(/Sample/)
    expect(Number(w.find('[data-testid="noise-map"]').attributes('data-count'))).toBeGreaterThan(10)
    const wind = panel(w, 'Wind at EBBR')
    expect(wind.attributes('data-status')).toBe('error')
    expect(wind.text()).toMatch(/HTTP 500/)
    expect(panel(w, 'Next three days').attributes('data-status')).toBe('error')
    w.unmount()
  })

  it('shows empty states for an empty sky and a partial weather payload', async () => {
    const { current: _c, daily: _d, ...bare } = WEATHER_OK
    routeFetch({
      'open-meteo': () => jsonResponse(bare),
      'opensky': () => jsonResponse({ time: 1, states: null })
    })
    const w = mountDashboard()
    await flushPromises()
    expect(panel(w, 'Aircraft').attributes('data-status')).toBe('empty')
    expect(panel(w, 'Wind at EBBR').attributes('data-status')).toBe('empty')
    expect(panel(w, 'Next three days').attributes('data-status')).toBe('empty')
    expect(w.find('[data-testid="weather-issues"]').exists()).toBe(true)
    w.unmount()
  })

  it('forces the sample without calling OpenSky', async () => {
    const mock = routeFetch({ 'open-meteo': () => jsonResponse(WEATHER_OK) })
    const w = mountDashboard(true)
    await flushPromises()
    expect(mock.mock.calls.some(c => String(c[0]).includes('opensky'))).toBe(false)
    expect(w.find('[data-testid="aircraft-source"]').text()).toMatch(/Sample/)
    expect(w.text()).toMatch(/Sample forced by \?sample=1/)
    w.unmount()
  })

  it('refreshes weather on demand', async () => {
    const mock = routeFetch({
      'open-meteo': () => jsonResponse(WEATHER_OK),
      'opensky': () => jsonResponse(OPENSKY_OK)
    })
    const w = mountDashboard()
    await flushPromises()
    await w.find('[data-testid="weather-refresh"]').trigger('click')
    await flushPromises()
    expect(mock.mock.calls.filter(c => String(c[0]).includes('open-meteo'))).toHaveLength(2)
    w.unmount()
  })

  it('polls OpenSky every 30 seconds only after opting in', async () => {
    vi.useFakeTimers()
    const mock = routeFetch({
      'open-meteo': () => jsonResponse(WEATHER_OK),
      'opensky': () => jsonResponse(OPENSKY_OK)
    })
    const w = mountDashboard()
    await flushPromises()
    const calls = () => mock.mock.calls.filter(c => String(c[0]).includes('opensky')).length
    expect(calls()).toBe(1)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2)
    expect(calls()).toBe(1)
    await w.find('[role="switch"]').trigger('click')
    await flushPromises()
    expect(calls()).toBe(2)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
    expect(calls()).toBe(3)
    w.unmount()
  })
})

describe('WindPanel', () => {
  it('shows a retry action on error', async () => {
    const w = mount(WindPanel, {
      props: { status: 'error', error: 'No response within 10 s', current: null },
      global: { plugins: [ui] }
    })
    expect(w.text()).toMatch(/Wind at EBBR unavailable/)
    expect(w.text()).toMatch(/No response within 10 s/)
    const retry = w.findAll('button').find(b => b.text() === 'Try again')!
    await retry.trigger('click')
    expect(w.emitted('refresh')).toHaveLength(1)
  })
})

describe('wantsSample', () => {
  it('reads ?sample=1 from the search or the hash', () => {
    expect(wantsSample({ search: '?sample=1', hash: '' })).toBe(true)
    expect(wantsSample({ search: '', hash: '#/?sample=1' })).toBe(true)
    expect(wantsSample({ search: '?sample=0', hash: '#/' })).toBe(false)
  })
})
