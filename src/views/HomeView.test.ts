// @vitest-environment happy-dom
/**
 * The dashboard's states on a stubbed fetch: the scaffold, loading, the ready panels, errors
 * that stay in their panel, and the sample fallback. The map is stubbed (Leaflet is tested by
 * the board and Bombadil in a real browser).
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import HomeView from '@/views/HomeView.vue'
import { SAMPLE_TRAFFIC } from '@/domain/sampleTraffic'

const weatherBody = {
  current: {
    time: '2026-12-17T14:15',
    wind_speed_10m: 14,
    wind_direction_10m: 240,
    wind_gusts_10m: 26,
    weather_code: 3,
  },
  daily: {
    time: ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
    wind_speed_10m_max: [14, 9, 18, 6],
    wind_gusts_10m_max: [25, 15, 30, 10],
    wind_direction_10m_dominant: [240, 70, 350, 200],
    weather_code: [3, 61, 80, 0],
    precipitation_sum: [0, 4.2, 9.8, 0],
  },
}

const openSkyBody = {
  time: 1766000000,
  states: [
    [
      '44a8c1',
      'BEL3LK',
      'Belgium',
      0,
      0,
      4.45,
      50.89,
      500,
      false,
      80,
      245,
      10,
      null,
      520,
      null,
      false,
      0,
      4,
    ],
  ],
}

type Reply = () => Promise<Response>
const json =
  (body: unknown, status = 200): Reply =>
  () =>
    Promise.resolve(new Response(JSON.stringify(body), { status }))
const unreachable: Reply = () => Promise.reject(new TypeError('Failed to fetch'))
const never: Reply = () => new Promise(() => {})

function stubFetch(weather: Reply, openSky: Reply) {
  const fetch = vi.fn((url: string) => (String(url).includes('open-meteo') ? weather() : openSky()))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

const MapStub = defineComponent({
  name: 'NoiseMapStub',
  props: { aircraft: { type: Array, default: () => [] }, field: { type: Object, default: null } },
  template: '<div class="map-stub" />',
})

async function render(query = '') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: HomeView }],
  })
  await router.push(`/${query}`)
  const wrapper = mount(HomeView, {
    global: {
      plugins: [router, ui],
      stubs: { NoiseMap: MapStub },
    },
  })
  return wrapper
}

const panels = (wrapper: Awaited<ReturnType<typeof render>>) =>
  wrapper.findAll('[data-panel-state]').map((p) => p.attributes('data-panel-state'))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HomeView', () => {
  it('renders the map and the panels’ scaffold, loading at first', async () => {
    stubFetch(never, never)
    const wrapper = await render()
    expect(wrapper.find('.map-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('Wind now at EBBR')
    expect(wrapper.text()).toContain('Next 3 days')
    expect(wrapper.text()).toContain('Noise levels table')
    expect(panels(wrapper)).toEqual(['loading', 'loading'])
    expect(wrapper.text()).toContain('Loading aircraft…')
    expect(wrapper.text()).toContain('not a regulatory noise contour')
  })

  it('shows the wind, the runway hint and the days when ready, and live traffic', async () => {
    const fetch = stubFetch(json(weatherBody), json(openSkyBody))
    const wrapper = await render()
    await flushPromises()
    expect(panels(wrapper)).toEqual(['ready', 'ready'])
    expect(wrapper.text()).toContain('WSW 240°')
    expect(wrapper.text()).toContain('Wind favours runway 25')
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
    expect(wrapper.text()).toMatch(/Live: 1 aircraft at \d\d:\d\d/)
    expect(wrapper.findComponent(MapStub).props('aircraft')).toHaveLength(1)
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('keeps a weather failure inside its panels, with a retry', async () => {
    stubFetch(json({}, 503), json(openSkyBody))
    const wrapper = await render()
    await flushPromises()
    expect(panels(wrapper)).toEqual(['error', 'error'])
    expect(wrapper.text()).toContain('The server is having trouble')
    expect(wrapper.find('.map-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('Live: 1 aircraft')
  })

  it('shows an empty wind panel when the answer has only days', async () => {
    stubFetch(json({ ...weatherBody, current: undefined }), json(openSkyBody))
    const wrapper = await render()
    await flushPromises()
    expect(panels(wrapper)).toEqual(['empty', 'ready'])
    expect(wrapper.text()).toContain('No current wind')
  })

  it('falls back to the sample, and says so, when OpenSky cannot be reached', async () => {
    stubFetch(json(weatherBody), unreachable)
    const wrapper = await render()
    await flushPromises()
    expect(wrapper.text()).toContain('OpenSky unreachable: sample traffic')
    expect(wrapper.findComponent(MapStub).props('aircraft')).toBe(SAMPLE_TRAFFIC)
  })

  it('does not ask OpenSky with ?sample=1', async () => {
    const fetch = stubFetch(json(weatherBody), json(openSkyBody))
    const wrapper = await render('?sample=1')
    await flushPromises()
    expect(fetch.mock.calls.map(([url]) => String(url)).some((u) => u.includes('opensky'))).toBe(
      false,
    )
    expect(wrapper.text()).toContain('Sample traffic')
    expect(wrapper.findComponent(MapStub).props('aircraft')).toBe(SAMPLE_TRAFFIC)
  })

  it('refreshes the weather on demand', async () => {
    const fetch = stubFetch(json(weatherBody), json(openSkyBody))
    const wrapper = await render()
    await flushPromises()
    const refresh = wrapper.findAll('button').find((b) => b.text().includes('Refresh weather'))!
    await refresh.trigger('click')
    await flushPromises()
    expect(fetch.mock.calls.filter(([url]) => String(url).includes('open-meteo'))).toHaveLength(2)
  })
})
