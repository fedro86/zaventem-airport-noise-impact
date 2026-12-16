// @vitest-environment happy-dom
/**
 * The dashboard with both services on a stubbed fetch (tests never reach the network) and the
 * Leaflet map stubbed: the scaffold, then loading, error, empty and ready in each block.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import { SAMPLE_AIRCRAFT } from '@/domain/aircraftSample'

const weatherBody = {
  current_units: { wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-17T14:15',
    wind_speed_10m: 14,
    wind_direction_10m: 236,
    wind_gusts_10m: 24,
    weather_code: 3,
  },
  daily: {
    time: ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
    weather_code: [3, 61, 2, 0],
    wind_speed_10m_max: [14, 18, 9, 6],
    wind_gusts_10m_max: [24, 33, 17, 11],
    wind_direction_10m_dominant: [236, 250, 80, 20],
    precipitation_sum: [0.2, 6.4, 0, 0],
  },
}

const trafficBody = {
  time: 1765980000,
  states: [
    [
      '4ca7b5',
      'RYR2LB',
      'Ireland',
      1,
      1,
      4.41,
      50.87,
      1600,
      false,
      125,
      250,
      12,
      null,
      1650,
      null,
      false,
      0,
      4,
    ],
    [
      '4ca7b6',
      'BEL3MA',
      'Belgium',
      1,
      1,
      4.47,
      50.89,
      300,
      false,
      90,
      244,
      10,
      null,
      320,
      null,
      false,
      0,
      6,
    ],
  ],
}

type Reply = { body?: unknown; status?: number; fail?: boolean; hang?: boolean }

function network(opensky: Reply, meteo: Reply) {
  const reply = (r: Reply) =>
    r.hang
      ? new Promise<Response>(() => {})
      : r.fail
        ? Promise.reject(new TypeError('Failed to fetch'))
        : Promise.resolve(
            new Response(typeof r.body === 'string' ? r.body : JSON.stringify(r.body ?? {}), {
              status: r.status ?? 200,
            }),
          )
  const stub = vi.fn((url: string | URL) =>
    String(url).includes('opensky-network.org') ? reply(opensky) : reply(meteo),
  )
  vi.stubGlobal('fetch', stub)
  return stub
}

async function render(path = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: HomeView }],
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(HomeView, {
    global: {
      plugins: [router],
      stubs: {
        NoiseMap: {
          props: ['aircraft', 'field'],
          template:
            '<div data-testid="map" :data-count="aircraft.length" :data-field="field ? 1 : 0" />',
        },
      },
    },
  })
  return wrapper
}

const block = (wrapper: Awaited<ReturnType<typeof render>>, title: string) =>
  wrapper.get(`section[aria-labelledby="${title}"]`)

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HomeView', () => {
  it('lays out the map, the key and every block at once', async () => {
    network({ hang: true }, { hang: true })
    const wrapper = await render()
    expect(wrapper.find('[data-testid="map"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Relative noise field')
    expect(wrapper.text()).toContain('not a regulatory contour')
    for (const id of ['traffic-title', 'wind-title', 'days-title', 'levels-title'])
      expect(wrapper.find(`section[aria-labelledby="${id}"]`).exists()).toBe(true)
    expect(wrapper.text()).toContain('not measurements')
  })

  it('shows loading in each block while the services answer', async () => {
    network({ hang: true }, { hang: true })
    const wrapper = await render()
    for (const id of ['traffic-title', 'wind-title', 'days-title'])
      expect(block(wrapper, id).find('[data-state="loading"]').exists()).toBe(true)
  })

  it('shows live aircraft, the wind with its hint and three days when all is well', async () => {
    network({ body: trafficBody }, { body: weatherBody })
    const wrapper = await render()
    await flushPromises()
    const traffic = block(wrapper, 'traffic-title')
    expect(traffic.find('[data-state="ready"]').exists()).toBe(true)
    expect(traffic.text()).toContain('2 aircraft')
    expect(traffic.text()).toContain('BEL3MA')
    expect(wrapper.get('[data-testid="map"]').attributes('data-count')).toBe('2')
    expect(wrapper.get('[data-testid="map"]').attributes('data-field')).toBe('1')
    expect(wrapper.text()).toContain('live from OpenSky')

    const wind = block(wrapper, 'wind-title')
    expect(wind.text()).toContain('236° SW')
    expect(wind.text()).toContain('14 kt')
    expect(wind.get('[data-testid="runway-hint"]').text()).toContain('Runway 25 hinted')

    const days = block(wrapper, 'days-title')
    expect(days.findAll('li')).toHaveLength(3)
    expect(days.text()).toContain('Fri 18 Dec')
    expect(days.text()).not.toContain('Thu 17 Dec')
  })

  it('falls back to the sample when OpenSky cannot be reached, and says so', async () => {
    network({ fail: true }, { body: weatherBody })
    const wrapper = await render()
    await flushPromises()
    const traffic = block(wrapper, 'traffic-title')
    expect(traffic.find('[data-state="error"]').exists()).toBe(true)
    expect(traffic.text()).toContain("OpenSky can't be reached")
    expect(traffic.text()).toContain(`sample of ${SAMPLE_AIRCRAFT.length} aircraft`)
    expect(wrapper.get('[data-testid="map"]').attributes('data-count')).toBe(
      String(SAMPLE_AIRCRAFT.length),
    )
    expect(wrapper.text()).toContain('bundled sample, not live')
    // The weather is unaffected.
    expect(block(wrapper, 'wind-title').find('[data-state="ready"]').exists()).toBe(true)
  })

  it('treats a malformed OpenSky answer the same way', async () => {
    network({ body: '<html>' }, { body: weatherBody })
    const wrapper = await render()
    await flushPromises()
    expect(block(wrapper, 'traffic-title').find('[data-state="error"]').exists()).toBe(true)
  })

  it('says when there is nobody in the study window', async () => {
    network({ body: { time: 1, states: null } }, { body: weatherBody })
    const wrapper = await render()
    await flushPromises()
    expect(block(wrapper, 'traffic-title').text()).toContain('No aircraft in the study window')
    expect(wrapper.get('[data-testid="map"]').attributes('data-field')).toBe('0')
  })

  it('keeps a weather failure inside the weather blocks', async () => {
    network({ body: trafficBody }, { status: 503 })
    const wrapper = await render()
    await flushPromises()
    expect(block(wrapper, 'wind-title').find('[data-state="error"]').exists()).toBe(true)
    expect(block(wrapper, 'wind-title').text()).toContain('Weather unavailable')
    expect(block(wrapper, 'days-title').find('[data-state="error"]').exists()).toBe(true)
    expect(block(wrapper, 'traffic-title').find('[data-state="ready"]').exists()).toBe(true)
  })

  it('shows each weather block empty when its part of the answer is missing', async () => {
    network({ body: trafficBody }, { body: { daily: weatherBody.daily } })
    const wrapper = await render()
    await flushPromises()
    expect(block(wrapper, 'wind-title').text()).toContain('No current wind')
    expect(block(wrapper, 'days-title').findAll('li')).toHaveLength(3)
  })

  it('refreshes the weather on demand', async () => {
    const stub = network({ body: trafficBody }, { body: weatherBody })
    const wrapper = await render()
    await flushPromises()
    const before = stub.mock.calls.length
    const refresh = block(wrapper, 'wind-title')
      .findAll('button')
      .find((b) => b.text() === 'Refresh')!
    await refresh.trigger('click')
    await flushPromises()
    expect(stub.mock.calls.length).toBe(before + 1)
    expect(String(stub.mock.calls.at(-1)?.[0])).toContain('api.open-meteo.com')
  })

  it('with ?sample=1, never asks OpenSky and shows the sample', async () => {
    const stub = network({ body: trafficBody }, { body: weatherBody })
    const wrapper = await render('/?sample=1')
    await flushPromises()
    expect(stub.mock.calls.some(([url]) => String(url).includes('opensky'))).toBe(false)
    expect(wrapper.get('[data-testid="map"]').attributes('data-count')).toBe(
      String(SAMPLE_AIRCRAFT.length),
    )
    expect(wrapper.text()).toContain('?sample=1')
  })

  it('does not poll OpenSky unless asked to', async () => {
    vi.useFakeTimers()
    const stub = network({ body: trafficBody }, { body: weatherBody })
    await render()
    await vi.advanceTimersByTimeAsync(120_000)
    expect(stub.mock.calls.filter(([url]) => String(url).includes('opensky'))).toHaveLength(1)
    vi.useRealTimers()
  })
})
