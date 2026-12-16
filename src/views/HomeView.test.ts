// @vitest-environment happy-dom
/**
 * The dashboard on a stubbed fetch (tests never reach the network): the scaffold, then the
 * loading, ready, empty and error states of each panel, the OpenSky fallback to the sample and
 * `?sample=1`. The Leaflet map is stubbed: its props are what the view decides.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleTraffic'

const WEATHER = {
  current_units: { wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-16T14:45',
    wind_speed_10m: 14,
    wind_direction_10m: 240,
    wind_gusts_10m: 25,
    weather_code: 61,
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn' },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
    weather_code: [61, 3, 0, 95],
    wind_speed_10m_max: [15, 9, 8, 22],
    wind_gusts_10m_max: [27, 15, 12, 38],
    wind_direction_10m_dominant: [240, 70, 245, 185],
    precipitation_sum: [2.4, 0, 0, 8.1],
  },
}

const STATES = {
  time: 1797457917,
  states: [
    [
      '3c71a1',
      'BCS262  ',
      'Germany',
      1,
      1,
      4.4504,
      50.8977,
      335.28,
      false,
      76.68,
      245.84,
      15.61,
      null,
      388.62,
      '4401',
      false,
      0,
      6,
    ],
  ],
}

type Reply = unknown | Error | 'never'

/** A fetch that answers by host: a body (JSON-encoded), a status, a rejection or nothing. */
function stubFetch(opensky: Reply, meteo: Reply, meteoStatus = 200) {
  const reply = (body: Reply, status = 200) => {
    if (body === 'never') return new Promise<Response>(() => {})
    if (body instanceof Error) return Promise.reject(body)
    return Promise.resolve(new Response(JSON.stringify(body), { status }))
  }
  const fetch = vi.fn((url: string) =>
    url.includes('opensky-network.org') ? reply(opensky) : reply(meteo, meteoStatus),
  )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

async function render(path = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'home', component: HomeView }],
  })
  await router.push(path)
  const wrapper = mount(HomeView, {
    global: { plugins: [router], stubs: { NoiseMap: true } },
    attachTo: document.body,
  })
  return wrapper
}

const section = (wrapper: Awaited<ReturnType<typeof render>>, id: string) =>
  wrapper.get(`section[aria-labelledby="${id}"]`)

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('HomeView', () => {
  it('renders the scaffold: map, key, and every panel with its heading', async () => {
    stubFetch('never', 'never')
    const wrapper = await render()
    expect(wrapper.find('noise-map-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('Aircraft noise around Brussels Airport')
    for (const heading of [
      'Traffic',
      'Wind at EBBR now',
      'Next three days',
      'Placeholder noise levels',
    ])
      expect(wrapper.text()).toContain(heading)
    expect(wrapper.text()).toContain('Not a regulatory noise contour')
    expect(wrapper.text()).toContain('not measurements')
  })

  it('shows loading in every panel while the services answer', async () => {
    stubFetch('never', 'never')
    const wrapper = await render()
    expect(section(wrapper, 'traffic-heading').text()).toContain('Asking OpenSky')
    expect(section(wrapper, 'wind-heading').text()).toContain('Reading the wind')
    expect(section(wrapper, 'days-heading').text()).toContain('Loading the forecast')
    expect(wrapper.findAll('[data-state="loading"]')).toHaveLength(3)
  })

  it('shows live traffic and the weather when both answer', async () => {
    const fetch = stubFetch(STATES, WEATHER)
    const wrapper = await render()
    await flushPromises()
    expect(section(wrapper, 'traffic-heading').text()).toContain('Live, OpenSky')
    expect(section(wrapper, 'traffic-heading').text()).toContain('1 aircraft')
    const wind = section(wrapper, 'wind-heading').text()
    expect(wind).toContain('240° WSW')
    expect(wind).toContain('14')
    expect(wind).toContain('Departures toward Brussels')
    const days = section(wrapper, 'days-heading').text()
    expect(days).not.toContain('16 Dec')
    expect(days).toContain('17 Dec')
    expect(days).toContain('19 Dec')
    const map = wrapper.getComponent({ name: 'NoiseMap' })
    expect(map.props('aircraft')).toHaveLength(1)
    expect(Math.max(...map.props('field').values)).toBeGreaterThan(0)
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('falls back to the sample, and says so, when OpenSky cannot be reached', async () => {
    stubFetch(new TypeError('Failed to fetch'), WEATHER)
    const wrapper = await render()
    await flushPromises()
    const traffic = section(wrapper, 'traffic-heading').text()
    expect(traffic).toContain('OpenSky can’t be reached')
    expect(traffic).toContain('bundled sample')
    expect(wrapper.getComponent({ name: 'NoiseMap' }).props('aircraft')).toHaveLength(
      SAMPLE_AIRCRAFT.length,
    )
    // The weather panel is unaffected.
    expect(section(wrapper, 'wind-heading').text()).toContain('240°')
  })

  it('forces the sample with ?sample=1, without asking OpenSky', async () => {
    const fetch = stubFetch(STATES, WEATHER)
    const wrapper = await render('/?sample=1')
    await flushPromises()
    expect(section(wrapper, 'traffic-heading').text()).toContain('Sample forced')
    expect(fetch.mock.calls.some(([url]) => String(url).includes('opensky'))).toBe(false)
  })

  it('keeps a weather failure inside the weather panels, with a retry', async () => {
    stubFetch(STATES, { error: true }, 503)
    const wrapper = await render()
    await flushPromises()
    const wind = section(wrapper, 'wind-heading')
    expect(wind.find('[role="alert"]').text()).toContain('Weather unavailable')
    expect(wind.text()).toContain('Try again')
    expect(section(wrapper, 'days-heading').find('[role="alert"]').exists()).toBe(true)
    expect(section(wrapper, 'traffic-heading').text()).toContain('Live, OpenSky')
  })

  it('shows empty states for an empty forecast and an empty sky', async () => {
    stubFetch({ time: 1, states: null }, { daily: { time: ['2026-12-16'] } })
    const wrapper = await render()
    await flushPromises()
    expect(section(wrapper, 'traffic-heading').text()).toContain('No aircraft in the study window')
    expect(section(wrapper, 'wind-heading').text()).toContain('No current wind')
    expect(section(wrapper, 'days-heading').text()).toContain('No forecast days after today')
  })

  it('refreshes the weather on demand and polls OpenSky only when asked', async () => {
    vi.useFakeTimers()
    try {
      const fetch = stubFetch(STATES, WEATHER)
      const wrapper = await render()
      await flushPromises()
      const openskyCalls = () =>
        fetch.mock.calls.filter(([url]) => String(url).includes('opensky')).length
      await vi.advanceTimersByTimeAsync(61_000)
      expect(openskyCalls()).toBe(1)

      await section(wrapper, 'traffic-heading').get('[role="switch"]').trigger('click')
      await vi.advanceTimersByTimeAsync(30_000)
      expect(openskyCalls()).toBe(2)

      const refresh = section(wrapper, 'wind-heading')
        .findAll('button')
        .find((b) => b.text().includes('Refresh weather'))!
      await refresh.trigger('click')
      await flushPromises()
      expect(fetch.mock.calls.filter(([url]) => String(url).includes('open-meteo'))).toHaveLength(2)
      wrapper.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
