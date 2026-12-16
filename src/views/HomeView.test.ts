// @vitest-environment happy-dom
/**
 * The dashboard on a stubbed network: its scaffold, and the loading, error, empty and ready
 * states of each panel. A failure stays in the panel that shows it. Tests never reach the
 * network: fetch answers by URL from the stubs below. The Leaflet map is stubbed (it needs a
 * real browser); its props are checked instead.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import { FORECAST_DAYS } from '@/domain/weather'
import { SAMPLE_STATES } from '@/services/openskySample'

const WEATHER = {
  current_units: { wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-16T23:45',
    wind_speed_10m: 12.8,
    wind_direction_10m: 193,
    wind_gusts_10m: 22.2,
    weather_code: 3,
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn' },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
    weather_code: [51, 53, 51, 55],
    wind_speed_10m_max: [13.2, 13.6, 13.6, 15.5],
    wind_gusts_10m_max: [22.7, 23.5, 23.3, 30.5],
    wind_direction_10m_dominant: [200, 195, 184, 178],
    precipitation_sum: [0.1, 2.9, 0.1, 2.98],
  },
}

const LIVE = {
  time: 1797460000,
  states: [
    [
      '4ca7b4',
      'EIN3BP  ',
      'Ireland',
      1,
      1,
      4.41,
      50.88,
      1200,
      false,
      95,
      246,
      7,
      null,
      1230,
      null,
      false,
      0,
      4,
    ],
    [
      '4ca7b5',
      'EIN4CQ  ',
      'Ireland',
      1,
      1,
      4.6,
      50.95,
      900,
      false,
      80,
      245,
      -3,
      null,
      920,
      null,
      false,
      0,
      6,
    ],
  ],
}

type Answer = () => Promise<Response>
const json =
  (body: unknown, status = 200): Answer =>
  () =>
    Promise.resolve(new Response(JSON.stringify(body), { status }))
const never: Answer = () => new Promise(() => {})

function stubNetwork({ weather, opensky }: { weather: Answer; opensky: Answer }) {
  const fetch = vi.fn((url: string | URL) =>
    String(url).includes('open-meteo') ? weather() : opensky(),
  )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

async function render(query: Record<string, string> = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'home', component: HomeView }],
  })
  await router.push({ path: '/', query })
  await router.isReady()
  const wrapper = mount(HomeView, {
    global: { plugins: [router], stubs: { NoiseMap: true } },
  })
  await flushPromises()
  return wrapper
}

const block = (wrapper: Awaited<ReturnType<typeof render>>, title: string) =>
  wrapper.findAll('section.home__block').find((s) => s.text().startsWith(title))!

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HomeView', () => {
  it('lays out the map, the legend and the panel blocks, all loading at first', async () => {
    stubNetwork({ weather: never, opensky: never })
    const wrapper = await render()
    expect(wrapper.find('noise-map-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('Aircraft noise, relative')
    expect(wrapper.text()).toContain('Not a regulatory')
    expect(wrapper.text()).toContain(`Next ${FORECAST_DAYS} days`)
    expect(wrapper.text()).toContain('Placeholder noise levels')
    expect(wrapper.text()).toContain('not measurements')
    expect(wrapper.text()).toContain('Loading the wind at EBBR')
    expect(wrapper.text()).toContain('Loading the forecast')
    expect(wrapper.text()).toContain('Asking OpenSky for aircraft')
    expect(wrapper.findAll('[data-state="loading"]')).toHaveLength(3)
  })

  it('shows the wind, the next days without today, and live aircraft when all answer', async () => {
    stubNetwork({ weather: json(WEATHER), opensky: json(LIVE) })
    const wrapper = await render()
    expect(wrapper.findAll('[data-state="ready"]')).toHaveLength(3)
    const wind = block(wrapper, 'Wind at EBBR')
    expect(wind.text()).toContain('193°')
    expect(wind.text()).toContain('13kt')
    expect(wind.text()).toContain('22 kt')
    expect(wind.text()).toContain('Overcast')
    expect(wind.text()).toContain('23:45')
    expect(wind.find('[aria-label^="Runway "]').exists()).toBe(true)
    const strips = block(wrapper, 'Next').findAll('li.strip')
    expect(strips).toHaveLength(FORECAST_DAYS)
    expect(strips[0]!.text()).toContain('17 Dec')
    const aircraft = block(wrapper, 'Aircraft')
    expect(aircraft.text()).toContain('Live from OpenSky')
    expect(aircraft.text()).toContain('2 aircraft')
    const map = wrapper.findComponent({ name: 'NoiseMap' })
    expect(map.props('aircraft')).toHaveLength(2)
    expect(map.props('field')).not.toBeNull()
  })

  it('keeps a weather failure in the weather blocks; the aircraft and map still work', async () => {
    stubNetwork({ weather: json({}, 503), opensky: json(LIVE) })
    const wrapper = await render()
    expect(block(wrapper, 'Wind at EBBR').find('[role="alert"]').text()).toContain(
      'Weather unavailable',
    )
    expect(block(wrapper, 'Next').find('[role="alert"]').text()).toContain('Forecast unavailable')
    expect(block(wrapper, 'Aircraft').find('[data-state="ready"]').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'NoiseMap' }).props('field')).not.toBeNull()
  })

  it('shows each weather block empty on its own when the answer is partial', async () => {
    stubNetwork({ weather: json({ daily: WEATHER.daily }), opensky: json(LIVE) })
    const wrapper = await render()
    expect(block(wrapper, 'Wind at EBBR').find('[data-state="empty"]').text()).toContain(
      'No current wind',
    )
    expect(block(wrapper, 'Next').findAll('li.strip')).toHaveLength(FORECAST_DAYS)
  })

  it('reads malformed weather JSON as an error in its blocks', async () => {
    stubNetwork({
      weather: () => Promise.resolve(new Response('{"current": ')),
      opensky: json(LIVE),
    })
    const wrapper = await render()
    expect(block(wrapper, 'Wind at EBBR').find('[role="alert"]').exists()).toBe(true)
  })

  it('falls back to the bundled sample, and says so, when OpenSky cannot be reached', async () => {
    stubNetwork({
      weather: json(WEATHER),
      opensky: () => Promise.reject(new TypeError('Failed to fetch')),
    })
    const wrapper = await render()
    const aircraft = block(wrapper, 'Aircraft')
    expect(aircraft.text()).toContain('OpenSky could not be reached')
    expect(aircraft.text()).toContain(`${SAMPLE_STATES.states.length} aircraft`)
    expect(wrapper.text()).toContain('in the bundled sample, not live traffic')
    expect(wrapper.findComponent({ name: 'NoiseMap' }).props('aircraft')).toHaveLength(
      SAMPLE_STATES.states.length,
    )
  })

  it('shows the sample without asking OpenSky with ?sample=1', async () => {
    const fetch = stubNetwork({ weather: json(WEATHER), opensky: json(LIVE) })
    const wrapper = await render({ sample: '1' })
    expect(fetch.mock.calls.some(([url]) => String(url).includes('opensky'))).toBe(false)
    expect(block(wrapper, 'Aircraft').text()).toContain('Bundled sample')
  })

  it('shows an empty window when OpenSky sees nobody', async () => {
    stubNetwork({ weather: json(WEATHER), opensky: json({ time: 1, states: null }) })
    const wrapper = await render()
    expect(block(wrapper, 'Aircraft').find('[data-state="empty"]').text()).toContain(
      'No aircraft in the study window',
    )
    expect(wrapper.findComponent({ name: 'NoiseMap' }).props('field')).toBeNull()
  })

  it('polls OpenSky only once the user turns polling on', async () => {
    vi.useFakeTimers()
    try {
      const fetch = stubNetwork({ weather: json(WEATHER), opensky: json(LIVE) })
      const wrapper = await render()
      const calls = () => fetch.mock.calls.filter(([url]) => String(url).includes('opensky')).length
      expect(calls()).toBe(1)
      await vi.advanceTimersByTimeAsync(120_000)
      expect(calls()).toBe(1)
      await block(wrapper, 'Aircraft').get('button[role="switch"]').trigger('click')
      await vi.advanceTimersByTimeAsync(60_000)
      expect(calls()).toBe(3)
      wrapper.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
