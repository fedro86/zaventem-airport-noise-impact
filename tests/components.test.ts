import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import App from '@nuxt/ui/components/App.vue'
import WindPanel from '../src/components/WindPanel.vue'
import ForecastPanel from '../src/components/ForecastPanel.vue'
import AircraftPanel from '../src/components/AircraftPanel.vue'
import NoisePanel from '../src/components/NoisePanel.vue'
import IndexPage from '../src/pages/index.vue'
import { parseForecast } from '../src/lib/weather'
import { SAMPLE_AIRCRAFT } from '../src/data/sampleAircraft'
import { forecastPayload } from './fixtures/forecast'
import { jsonResponse, mockFetch } from './helpers'

/** Mount inside UApp with the Nuxt UI plugin, as the real app does. */
function mountInApp(component: unknown, props: Record<string, unknown> = {}) {
  const Wrapper = defineComponent({
    setup: () => () => h(App, null, { default: () => h(component as never, props) })
  })
  return mount(Wrapper, {
    attachTo: document.body,
    global: {
      plugins: [ui],
      stubs: { NoiseMap: { template: '<div data-testid="noise-map-stub" />' } }
    }
  })
}

const report = parseForecast(forecastPayload())

describe('WindPanel', () => {
  it('shows a loading state', () => {
    const w = mountInApp(WindPanel, { status: 'loading', current: null, error: null })
    expect(w.find('[data-state="loading"]').exists()).toBe(true)
    expect(w.find('[data-testid="panel-loading"]').exists()).toBe(true)
  })

  it('shows an error state with the message', () => {
    const w = mountInApp(WindPanel, { status: 'error', current: null, error: 'Server answered HTTP 503' })
    expect(w.find('[data-testid="panel-error"]').text()).toContain('HTTP 503')
    expect(w.find('[role="alert"]').exists()).toBe(true)
  })

  it('shows an empty state', () => {
    const w = mountInApp(WindPanel, { status: 'empty', current: null, error: 'empty' })
    expect(w.find('[data-testid="panel-empty"]').exists()).toBe(true)
  })

  it('shows wind, gust, sky, time, compass and runway when ready', () => {
    const w = mountInApp(WindPanel, { status: 'ready', current: report.current, error: null, warnings: [] })
    const text = w.find('[data-testid="wind-ready"]').text()
    expect(text).toContain('12 kt')
    expect(text).toContain('SW 230°')
    expect(text).toContain('Gust 21 kt')
    expect(text).toContain('Overcast')
    expect(text).toContain('14:00')
    expect(w.find('[data-testid="wind-needle"]').attributes('transform')).toBe('rotate(230)')
    expect(w.find('[data-testid="runway-tag"]').text()).toContain('RWY 25')
  })

  it('emits refresh', async () => {
    const w = mountInApp(WindPanel, { status: 'ready', current: report.current, error: null })
    await w.find('[data-testid="weather-refresh"]').trigger('click')
    expect(w.findComponent(WindPanel).emitted('refresh')).toHaveLength(1)
  })
})

describe('ForecastPanel', () => {
  it('renders loading, error and empty states', () => {
    expect(mountInApp(ForecastPanel, { status: 'loading', days: [], error: null }).find('[data-testid="panel-loading"]').exists()).toBe(true)
    expect(mountInApp(ForecastPanel, { status: 'error', days: [], error: 'timeout' }).find('[data-testid="panel-error"]').text()).toContain('timeout')
    expect(mountInApp(ForecastPanel, { status: 'ready', days: [], error: null }).find('[data-testid="panel-empty"]').exists()).toBe(true)
  })

  it('renders three days with runway tags', () => {
    const w = mountInApp(ForecastPanel, { status: 'ready', days: report.days, error: null })
    const days = w.findAll('[data-testid="forecast-day"]')
    expect(days).toHaveLength(3)
    expect(days[0]!.text()).toContain('Wed 16 Dec')
    expect(days[0]!.text()).toContain('4.5 mm')
    expect(days[0]!.text()).toContain('RWY 07')
  })
})

describe('AircraftPanel', () => {
  const base = { error: null, updatedAt: 1765800000, busy: false, canPoll: true, forceSample: false }

  it('shows loading', () => {
    const w = mountInApp(AircraftPanel, { ...base, status: 'loading', source: 'live', aircraft: [] })
    expect(w.find('[data-testid="panel-loading"]').exists()).toBe(true)
  })

  it('says when OpenSky failed and the sample is shown', () => {
    const w = mountInApp(AircraftPanel, {
      ...base,
      status: 'fallback',
      source: 'sample',
      aircraft: SAMPLE_AIRCRAFT,
      error: 'OpenSky could not be reached (Network error). Showing the bundled sample instead.'
    })
    expect(w.find('[data-testid="panel-error"]').text()).toContain('OpenSky could not be reached')
    expect(w.find('[data-testid="aircraft-source"]').text()).toBe('Sample')
    expect(w.find('[data-testid="aircraft-ready"]').text()).toContain(String(SAMPLE_AIRCRAFT.length))
  })

  it('shows an empty sky', () => {
    const w = mountInApp(AircraftPanel, { ...base, status: 'empty', source: 'live', aircraft: [] })
    expect(w.find('[data-testid="panel-empty"]').exists()).toBe(true)
  })

  it('shows live counts and the opt-in poll switch', () => {
    const w = mountInApp(AircraftPanel, { ...base, status: 'ready', source: 'live', aircraft: SAMPLE_AIRCRAFT })
    expect(w.find('[data-testid="aircraft-source"]').text()).toContain('Live')
    expect(w.text()).toContain('Poll every 30 s')
    expect(w.find('[role="switch"]').attributes('aria-checked')).toBe('false')
  })
})

describe('NoisePanel', () => {
  it('states that the field is relative and the dB values are placeholders', () => {
    const w = mountInApp(NoisePanel)
    expect(w.find('[data-testid="noise-disclaimer"]').text()).toContain('not a regulatory noise contour')
    expect(w.text()).toContain('not measurements')
    expect(w.text()).toContain('B744')
  })
})

describe('dashboard page', () => {
  it('renders the scaffold, falls back to the sample when OpenSky fails, and shows weather', async () => {
    mockFetch((url) => {
      if (url.includes('opensky')) return jsonResponse('Service unavailable', 503)
      return jsonResponse(forecastPayload())
    })
    const w = mountInApp(IndexPage)
    expect(w.find('[data-testid="dashboard"]').exists()).toBe(true)
    expect(w.text()).toContain('Zaventem aircraft noise')
    await flushPromises()
    await flushPromises()
    expect(w.find('section[aria-label="Aircraft"]').attributes('data-state')).toBe('fallback')
    expect(w.text()).toContain('HTTP 503')
    expect(w.find('[data-testid="wind-ready"]').exists()).toBe(true)
    expect(w.findAll('[data-testid="forecast-day"]')).toHaveLength(3)
  })

  it('keeps the aircraft panel working when the weather request fails', async () => {
    mockFetch((url) => {
      if (url.includes('opensky')) return jsonResponse({ time: 1765800000, states: [['abc123', 'X1', 'BE', 0, 0, 4.4, 50.9, 500, false, 80, 245, 5, null, 520, null, false, 0, 4]] })
      throw new TypeError('Failed to fetch')
    })
    const w = mountInApp(IndexPage)
    await flushPromises()
    await flushPromises()
    expect(w.find('section[aria-label="Aircraft"]').attributes('data-state')).toBe('ready')
    expect(w.find('[data-testid="aircraft-source"]').text()).toContain('Live')
    expect(w.find('section[aria-label="Wind now · EBBR"]').attributes('data-state')).toBe('error')
    expect(w.text()).toContain('Network error')
  })
})
