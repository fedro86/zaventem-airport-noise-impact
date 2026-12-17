// @vitest-environment happy-dom
/**
 * The dashboard on a stubbed fetch: the scaffold (map and cards), then the loading, error,
 * empty and ready states of each card, and the sample fallback. The map is stubbed: Leaflet
 * has its own board cases, and happy-dom has no layout for it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

function weatherPayload() {
  const days = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']
  const time = days.flatMap((d) =>
    Array.from({ length: 24 }, (_, h) => `${d}T${String(h).padStart(2, '0')}:00`),
  )
  return {
    current: {
      time: '2026-12-17T14:15',
      wind_speed_10m: 6,
      wind_direction_10m: 240,
      wind_gusts_10m: 10,
      weather_code: 3,
    },
    hourly: { time, wind_speed_10m: time.map(() => 5), wind_direction_10m: time.map(() => 70) },
    daily: {
      time: days,
      weather_code: [3, 61, 0, 2],
      wind_gusts_10m_max: [9, 9, 9, 9],
      precipitation_sum: [0, 2, 0, 0],
    },
  }
}

const opensky = {
  time: 1,
  states: [
    [
      '44a832',
      'BEL3PG',
      'Belgium',
      1,
      1,
      4.4,
      50.88,
      600,
      false,
      85,
      245,
      5,
      null,
      640,
      null,
      false,
      0,
      4,
    ],
  ],
}

type Answer = unknown | Error | 'hang'

function stubFetch(weather: Answer, aircraft: Answer) {
  const respond = (answer: Answer, init?: RequestInit) => {
    if (answer === 'hang')
      return new Promise((_resolve, reject) =>
        init?.signal?.addEventListener('abort', () =>
          reject(new DOMException('aborted', 'AbortError')),
        ),
      )
    if (answer instanceof Error) return Promise.reject(answer)
    if (typeof answer === 'number') return Promise.resolve(new Response('{}', { status: answer }))
    return Promise.resolve(new Response(JSON.stringify(answer)))
  }
  const fetch = vi.fn((url: string, init?: RequestInit) =>
    respond(String(url).includes('open-meteo') ? weather : aircraft, init),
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
  await flushPromises()
  return wrapper
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('HomeView', () => {
  it('lays out the map and the four cards', async () => {
    stubFetch('hang', 'hang')
    const wrapper = await render()
    expect(wrapper.findComponent({ name: 'NoiseMap' }).exists()).toBe(true)
    for (const title of ['Wind at EBBR', 'Next 3 days', 'Aircraft', 'Placeholder noise levels'])
      expect(wrapper.text()).toContain(title)
    expect(wrapper.text()).toContain('Not a regulatory contour, not a measurement.')
  })

  it('shows every card loading while the answers are on their way', async () => {
    stubFetch('hang', 'hang')
    const wrapper = await render()
    const states = wrapper
      .findAll('[data-panel-state]')
      .map((panel) => panel.attributes('data-panel-state'))
    expect(states).toEqual(['loading', 'loading', 'loading'])
    expect(wrapper.text()).toContain('Loading the wind…')
    expect(wrapper.text()).toContain('Looking for aircraft…')
  })

  it('shows the wind, the days with their runway tag, and live aircraft when ready', async () => {
    stubFetch(weatherPayload(), opensky)
    const wrapper = await render()
    const states = wrapper
      .findAll('[data-panel-state]')
      .map((panel) => panel.attributes('data-panel-state'))
    expect(states).toEqual(['ready', 'ready', 'ready'])
    expect(wrapper.text()).toContain('WSW')
    expect(wrapper.text()).toContain('12 kt') // 6 m/s
    expect(wrapper.text()).toContain('Overcast')
    expect(wrapper.findAll('.forecast-days__row')).toHaveLength(3)
    expect(wrapper.text()).toContain('Live, OpenSky')
    expect(wrapper.text()).toContain('Live: 1 aircraft')
  })

  it('keeps a weather failure in the weather cards, and falls back to the sample for aircraft', async () => {
    stubFetch(503, new TypeError('Failed to fetch'))
    const wrapper = await render()
    const states = wrapper
      .findAll('[data-panel-state]')
      .map((panel) => panel.attributes('data-panel-state'))
    expect(states).toEqual(['error', 'error', 'ready'])
    expect(wrapper.text()).toContain('Weather: The server is having trouble')
    expect(wrapper.text()).toContain('OpenSky couldn’t be reached')
    expect(wrapper.text()).toContain('Bundled sample')
    expect(wrapper.findComponent({ name: 'NoiseMap' }).exists()).toBe(true)
  })

  it('shows empty cards for an empty answer and an empty sky', async () => {
    stubFetch({}, { time: 1, states: null })
    const wrapper = await render()
    const states = wrapper
      .findAll('[data-panel-state]')
      .map((panel) => panel.attributes('data-panel-state'))
    expect(states).toEqual(['empty', 'empty', 'empty'])
    expect(wrapper.text()).toContain('No aircraft in the study window right now')
  })

  it('shows the wind but an empty forecast for a partial answer', async () => {
    const partial = weatherPayload() as Partial<ReturnType<typeof weatherPayload>>
    delete partial.hourly
    stubFetch(partial, opensky)
    const wrapper = await render()
    const states = wrapper
      .findAll('[data-panel-state]')
      .map((panel) => panel.attributes('data-panel-state'))
    expect(states).toEqual(['ready', 'empty', 'ready'])
  })

  it('uses the sample without asking OpenSky with ?sample=1', async () => {
    const fetch = stubFetch(weatherPayload(), opensky)
    const wrapper = await render('/?sample=1')
    expect(fetch.mock.calls.some(([url]) => String(url).includes('opensky'))).toBe(false)
    expect(wrapper.text()).toContain('Sample asked for in the address')
    expect(wrapper.text()).not.toContain('Follow live traffic')
  })

  it('refreshes the weather on Refresh', async () => {
    const fetch = stubFetch(weatherPayload(), opensky)
    const wrapper = await render()
    const before = fetch.mock.calls.filter(([url]) => String(url).includes('open-meteo')).length
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Refresh'))!
      .trigger('click')
    await flushPromises()
    expect(fetch.mock.calls.filter(([url]) => String(url).includes('open-meteo')).length).toBe(
      before + 1,
    )
  })
})
