// @vitest-environment happy-dom
/**
 * The dashboard view against a mocked fetch (never the network): scaffold, loading, error and
 * ready states, the sample fallback and opt-in polling. The Leaflet map is stubbed: it is
 * rendered from props only, and its inputs are asserted instead.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import NoiseMapView from '@/views/NoiseMapView.vue'
import { jsonResponse, openMeteoPayload, openSkyPayload } from '@/__tests__/fixtures/payloads'

type Handler = (url: string) => Promise<Response>

let openSky: Handler
let openMeteo: Handler
const fetchMock = vi.fn((input: string | URL | Request) => {
  const url = String(input instanceof Request ? input.url : input)
  if (url.startsWith('https://opensky-network.org/')) return openSky(url)
  if (url.startsWith('https://api.open-meteo.com/')) return openMeteo(url)
  return Promise.reject(new Error(`Unexpected request in a test: ${url}`))
})

const never: Handler = () => new Promise<Response>(() => {})
const calls = (host: string) =>
  fetchMock.mock.calls.filter(([u]) => String(u).includes(host)).length

async function mountView(path = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'home', component: NoiseMapView }],
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(NoiseMapView, {
    global: { plugins: [router], stubs: { NoiseMap: true } },
  })
  return wrapper
}

const panel = (wrapper: Awaited<ReturnType<typeof mountView>>, label: string) =>
  wrapper.get(`section[aria-label="${label}"]`)

beforeEach(() => {
  fetchMock.mockClear()
  openSky = async () => jsonResponse(openSkyPayload)
  openMeteo = async () => jsonResponse(openMeteoPayload)
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('NoiseMapView', () => {
  it('renders the scaffold with every panel loading', async () => {
    openSky = never
    openMeteo = never
    const wrapper = await mountView()
    expect(wrapper.findComponent({ name: 'NoiseMap' }).exists()).toBe(true)
    for (const label of ['Wind at EBBR', 'Next three days', 'Aircraft']) {
      expect(panel(wrapper, label).attributes('data-status')).toBe('loading')
    }
    expect(wrapper.text()).toContain('Relative field, not a regulatory contour.')
    expect(wrapper.text()).toContain('not measurements')
    expect(wrapper.get('[data-testid="map-status"]').text()).toContain('Loading aircraft')
    expect(calls('opensky')).toBe(1)
    expect(calls('open-meteo')).toBe(1)
  })

  it('shows live aircraft and the weather when both answer', async () => {
    const wrapper = await mountView()
    await flushPromises()

    const wind = panel(wrapper, 'Wind at EBBR')
    expect(wind.attributes('data-status')).toBe('ready')
    expect(wind.text()).toContain('12 kt')
    expect(wind.text()).toContain('Runway 25')

    const forecast = panel(wrapper, 'Next three days')
    expect(forecast.attributes('data-status')).toBe('ready')
    expect(forecast.findAll('li')).toHaveLength(3)

    const traffic = panel(wrapper, 'Aircraft')
    expect(traffic.attributes('data-status')).toBe('ready')
    expect(traffic.text()).toContain('Live · OpenSky')
    expect(traffic.text()).not.toContain('Sample data')

    const map = wrapper.findComponent({ name: 'NoiseMap' })
    expect(map.props('markers')).toHaveLength(3)
    expect(map.props('sources').length).toBeGreaterThan(3)
    expect(wrapper.find('[data-testid="map-status"]').exists()).toBe(false)
  })

  it('keeps failures inside their panels and falls back to the sample', async () => {
    openSky = async () => {
      throw new TypeError('Failed to fetch')
    }
    openMeteo = async () => jsonResponse({ error: true }, { status: 503 })
    const wrapper = await mountView()
    await flushPromises()

    for (const label of ['Wind at EBBR', 'Next three days']) {
      expect(panel(wrapper, label).attributes('data-status')).toBe('error')
      expect(panel(wrapper, label).text()).toContain('HTTP 503')
    }
    const traffic = panel(wrapper, 'Aircraft')
    expect(traffic.attributes('data-status')).toBe('ready')
    expect(traffic.text()).toContain('Sample data')
    expect(traffic.text()).toContain(
      'OpenSky could not be reached (Network error: Failed to fetch)',
    )
    expect(wrapper.get('[data-testid="map-status"]').text()).toContain('Sample aircraft')

    const map = wrapper.findComponent({ name: 'NoiseMap' })
    expect(map.exists()).toBe(true)
    expect(map.props('markers').length).toBeGreaterThan(5)
    expect(map.props('sources').length).toBeGreaterThan(10)
  })

  it('falls back to the sample on malformed OpenSky JSON', async () => {
    openSky = async () => jsonResponse('{"states": [')
    const wrapper = await mountView()
    await flushPromises()
    expect(panel(wrapper, 'Aircraft').text()).toContain('The response is not valid JSON.')
  })

  it('shows the empty states for empty payloads', async () => {
    openSky = async () => jsonResponse({ time: 1797372643, states: null })
    openMeteo = async () => jsonResponse({})
    const wrapper = await mountView()
    await flushPromises()
    for (const label of ['Wind at EBBR', 'Next three days', 'Aircraft']) {
      expect(panel(wrapper, label).attributes('data-status')).toBe('empty')
    }
    expect(wrapper.get('[data-testid="map-status"]').text()).toContain('No aircraft')
  })

  it('shows a partial weather payload: current wind without forecast days', async () => {
    const partial: Record<string, unknown> = { ...openMeteoPayload }
    delete partial.daily
    openMeteo = async () => jsonResponse(partial)
    const wrapper = await mountView()
    await flushPromises()
    expect(panel(wrapper, 'Wind at EBBR').attributes('data-status')).toBe('ready')
    expect(panel(wrapper, 'Next three days').attributes('data-status')).toBe('empty')
  })

  it('forces the sample with ?sample=1 and never calls OpenSky', async () => {
    const wrapper = await mountView('/?sample=1')
    await flushPromises()
    expect(calls('opensky')).toBe(0)
    const traffic = panel(wrapper, 'Aircraft')
    expect(traffic.text()).toContain('Sample forced by ?sample=1')
    expect(traffic.get('button[role="switch"]').attributes('disabled')).toBeDefined()
  })

  it('refreshes the weather on Retry after an error', async () => {
    openMeteo = async () => {
      throw new TypeError('offline')
    }
    const wrapper = await mountView()
    await flushPromises()
    expect(panel(wrapper, 'Wind at EBBR').attributes('data-status')).toBe('error')

    openMeteo = async () => jsonResponse(openMeteoPayload)
    await wrapper.get('button[aria-label="Refresh weather"]').trigger('click')
    await flushPromises()
    expect(panel(wrapper, 'Wind at EBBR').attributes('data-status')).toBe('ready')
    expect(calls('open-meteo')).toBe(2)
  })

  it('polls OpenSky every 30 s only once polling is on', async () => {
    vi.useFakeTimers()
    const wrapper = await mountView()
    await flushPromises()
    expect(calls('opensky')).toBe(1)

    await vi.advanceTimersByTimeAsync(60_000)
    expect(calls('opensky')).toBe(1)

    await panel(wrapper, 'Aircraft').get('button[role="switch"]').trigger('click')
    await flushPromises()
    expect(calls('opensky')).toBe(2)
    await vi.advanceTimersByTimeAsync(30_000)
    expect(calls('opensky')).toBe(3)

    await panel(wrapper, 'Aircraft').get('button[role="switch"]').trigger('click')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(calls('opensky')).toBe(3)
    wrapper.unmount()
  })
})
