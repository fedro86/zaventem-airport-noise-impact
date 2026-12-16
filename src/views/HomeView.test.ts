// @vitest-environment happy-dom
/**
 * The dashboard's panels in their states, on a stubbed fetch (never the network). The map
 * (Leaflet) is stubbed: its own test is src/components/NoiseMap.test.ts.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

const forecast = {
  current_units: { wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-16T14:15',
    wind_speed_10m: 12,
    wind_direction_10m: 240,
    wind_gusts_10m: 22,
    weather_code: 3,
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn' },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
    weather_code: [3, 61, 2, 0, 45],
    wind_speed_10m_max: [14, 18, 12, 6, 4],
    wind_gusts_10m_max: [26, 33, 17, 11, 8],
    wind_direction_10m_dominant: [240, 225, 70, 20, 190],
    precipitation_sum: [0.4, 6.2, 0, 0, 0.1],
  },
}

const states = {
  time: 1765900000,
  states: [
    [
      '4ca7b4',
      'RYR12AB ',
      'Ireland',
      1,
      1,
      4.42,
      50.88,
      1219,
      false,
      95,
      246,
      7,
      null,
      1280,
      null,
      false,
      0,
      4,
    ],
  ],
}

type Reply = unknown | Error | 'hang'

/** Stubs fetch per host: a body (200), an Error (network failure), a Response, or 'hang'. */
function stubFetch(replies: { weather: Reply; opensky: Reply }) {
  const fetchMock = vi.fn((url: string, init: RequestInit) => {
    const reply = String(url).includes('open-meteo') ? replies.weather : replies.opensky
    if (reply === 'hang')
      return new Promise((_resolve, reject) =>
        init.signal?.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        ),
      )
    if (reply instanceof Error) return Promise.reject(reply)
    if (reply instanceof Response) return Promise.resolve(reply)
    return Promise.resolve(new Response(JSON.stringify(reply)))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function render(path = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'home', component: HomeView }],
  })
  await router.push(path)
  const wrapper = mount(HomeView, {
    global: { plugins: [router], stubs: { NoiseMap: true } },
  })
  return wrapper
}

const section = (wrapper: Awaited<ReturnType<typeof render>>, id: string) =>
  wrapper.get(`section[aria-labelledby="${id}"]`)

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('HomeView', () => {
  it('renders the scaffold at once: map, legend, panels loading', async () => {
    stubFetch({ weather: 'hang', opensky: 'hang' })
    const wrapper = await render()
    expect(wrapper.find('noise-map-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('Aircraft noise around Brussels Airport')
    expect(wrapper.text()).toContain('Not a regulatory contour')
    expect(wrapper.text()).toContain('They are not measurements')
    for (const id of ['home-wind', 'home-forecast', 'home-traffic'])
      expect(section(wrapper, id).find('[data-state="loading"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('shows the wind, the runway hint, three days and live aircraft when ready', async () => {
    const fetchMock = stubFetch({ weather: forecast, opensky: states })
    const wrapper = await render()
    await flushPromises()
    const wind = section(wrapper, 'home-wind')
    expect(wind.find('[data-state="ready"]').exists()).toBe(true)
    expect(wind.text()).toContain('WSW 240°')
    expect(wind.text()).toContain('12 kt')
    expect(wind.text()).toContain('22 kt')
    expect(wind.text()).toContain('Overcast')
    expect(wind.text()).toContain('14:15')
    expect(wind.text()).toContain('Runway 25')
    const days = section(wrapper, 'home-forecast').findAll('li')
    expect(days).toHaveLength(3)
    expect(days[0]!.text()).toContain('17 Dec')
    expect(days[1]!.text()).toContain('RWY 07')
    expect(days[2]!.text()).toContain('RWY 01/19')
    const traffic = section(wrapper, 'home-traffic')
    expect(traffic.text()).toContain('Live, OpenSky')
    expect(traffic.text()).toContain('1 aircraft')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('keeps a weather failure inside its panels and falls back to the sample on OpenSky errors', async () => {
    stubFetch({
      weather: new Response('down', { status: 503 }),
      opensky: new TypeError('Failed to fetch'),
    })
    const wrapper = await render()
    await flushPromises()
    for (const id of ['home-wind', 'home-forecast']) {
      const panel = section(wrapper, id)
      expect(panel.find('[data-state="error"]').exists()).toBe(true)
      expect(panel.get('[role="alert"]').text()).toContain('the server is having trouble')
    }
    const traffic = section(wrapper, 'home-traffic')
    expect(traffic.find('[data-state="ready"]').exists()).toBe(true)
    expect(traffic.text()).toContain('OpenSky can’t be reached')
    expect(traffic.text()).toContain('Sample')
    expect(wrapper.findComponent({ name: 'NoiseMap' }).props('aircraft').length).toBeGreaterThan(5)
    wrapper.unmount()
  })

  it('retries the weather from the error state', async () => {
    const fetchMock = stubFetch({ weather: new TypeError('offline'), opensky: states })
    const wrapper = await render()
    await flushPromises()
    fetchMock.mockImplementation(() => Promise.resolve(new Response(JSON.stringify(forecast))))
    await section(wrapper, 'home-wind').get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(section(wrapper, 'home-wind').find('[data-state="ready"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('shows empty states for an empty forecast and an empty sky', async () => {
    stubFetch({ weather: {}, opensky: { time: 1, states: null } })
    const wrapper = await render()
    await flushPromises()
    expect(section(wrapper, 'home-wind').text()).toContain('No current wind in the answer')
    expect(section(wrapper, 'home-forecast').text()).toContain('No forecast days in the answer')
    expect(section(wrapper, 'home-traffic').text()).toContain('No aircraft in the study window')
    wrapper.unmount()
  })

  it('treats malformed OpenSky JSON like an outage: sample, said plainly', async () => {
    stubFetch({ weather: forecast, opensky: new Response('<html>busy</html>') })
    const wrapper = await render()
    await flushPromises()
    expect(section(wrapper, 'home-traffic').text()).toContain('Unexpected data')
    wrapper.unmount()
  })

  it('forces the sample with ?sample=1 and never asks OpenSky', async () => {
    const fetchMock = stubFetch({ weather: forecast, opensky: states })
    const wrapper = await render('/?sample=1')
    await flushPromises()
    expect(
      fetchMock.mock.calls.map(([url]) => String(url)).some((u) => u.includes('opensky')),
    ).toBe(false)
    const traffic = section(wrapper, 'home-traffic')
    expect(traffic.text()).toContain('?sample=1')
    expect(traffic.find('[role="switch"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('polls OpenSky every 30 seconds only once switched on', async () => {
    vi.useFakeTimers()
    const fetchMock = stubFetch({ weather: forecast, opensky: states })
    const wrapper = await render()
    await flushPromises()
    const openskyCalls = () =>
      fetchMock.mock.calls.filter(([url]) => String(url).includes('opensky')).length
    expect(openskyCalls()).toBe(1)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(openskyCalls()).toBe(1)
    await section(wrapper, 'home-traffic').get('[role="switch"]').trigger('click')
    await vi.advanceTimersByTimeAsync(30_000)
    expect(openskyCalls()).toBe(2)
    await vi.advanceTimersByTimeAsync(30_000)
    expect(openskyCalls()).toBe(3)
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(openskyCalls()).toBe(3)
  })

  it('refreshes the weather and the aircraft on Refresh', async () => {
    const fetchMock = stubFetch({ weather: forecast, opensky: states })
    const wrapper = await render()
    await flushPromises()
    const refresh = wrapper.findAll('button').find((b) => b.text().includes('Refresh'))!
    await refresh.trigger('click')
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(4)
    wrapper.unmount()
  })
})
