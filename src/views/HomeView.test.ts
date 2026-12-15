// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import HomeView from '@/views/HomeView.vue'

const MOCK_WEATHER_JSON = {
  current_units: { wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-16T11:30',
    wind_speed_10m: 12.4,
    wind_direction_10m: 252,
    wind_gusts_10m: 19.8,
    weather_code: 2,
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn' },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
    weather_code: [2, 61, 3, 0],
    wind_speed_10m_max: [13, 17, 11, 8],
    wind_gusts_10m_max: [20, 26, 17, 13],
    wind_direction_10m_dominant: [250, 240, 70, 15],
    precipitation_sum: [0, 4.2, 0.5, 0],
    precipitation_probability_max: [10, 75, 30, 5],
  },
}

const MOCK_OPENSKY_JSON = {
  time: 1_765_840_800,
  states: [
    [
      '44ccc8',
      'BEL777 ',
      'Belgium',
      1_765_840_795,
      1_765_840_800,
      4.45,
      50.9,
      360,
      false,
      88,
      248,
      9.2,
      null,
      380,
      '1000',
      false,
      0,
      4,
    ],
  ],
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('HomeView dashboard', () => {
  it('renders the scaffold and loading states while mocked fetch requests are pending', () => {
    const pendingFetch = vi.fn(() => new Promise<Response>(() => {}))
    vi.stubGlobal('fetch', pendingFetch)

    const wrapper = mount(HomeView, { props: { forceSample: false } })
    expect(wrapper.text()).toContain('Zaventem Noise')
    expect(wrapper.text()).toContain('EBBR')
    expect(
      wrapper.find('[aria-label="Brussels Airport aircraft noise density map"]').exists(),
    ).toBe(true)
    expect(wrapper.find('[aria-label="Noise field legend"]').exists()).toBe(true)
    expect(wrapper.findAll('[aria-busy="true"]').length).toBeGreaterThanOrEqual(2)
    expect(pendingFetch).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('transitions to ready state with live OpenSky traffic and Open-Meteo wind', async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('open-meteo.com')) {
        return new Response(JSON.stringify(MOCK_WEATHER_JSON), { status: 200 })
      }
      if (url.includes('opensky-network.org')) {
        return new Response(JSON.stringify(MOCK_OPENSKY_JSON), { status: 200 })
      }
      throw new Error(`Unexpected URL: ${url}`)
    })
    vi.stubGlobal('fetch', mockFetch)

    const wrapper = mount(HomeView, { props: { forceSample: false } })
    await flushPromises()

    expect(wrapper.text()).toContain('12.4')
    expect(wrapper.text()).toContain('RWY 25')
    expect(wrapper.text()).toContain('RWY 07')
    expect(wrapper.text()).toContain('BEL777')
    expect(wrapper.text()).toContain('Live')

    // Weather refresh button triggers a fresh Open-Meteo call
    const weatherCallsBefore = mockFetch.mock.calls.filter(([u]) =>
      String(u).includes('open-meteo.com'),
    ).length
    await wrapper.get('button[aria-label="Refresh weather"]').trigger('click')
    await flushPromises()
    const weatherCallsAfter = mockFetch.mock.calls.filter(([u]) =>
      String(u).includes('open-meteo.com'),
    ).length
    expect(weatherCallsAfter).toBe(weatherCallsBefore + 1)

    wrapper.unmount()
  })

  it('isolates weather failure in WindPanel while keeping the map and traffic working', async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('open-meteo.com')) {
        return new Response('Upstream error', { status: 502 })
      }
      return new Response(JSON.stringify(MOCK_OPENSKY_JSON), { status: 200 })
    })
    vi.stubGlobal('fetch', mockFetch)

    const wrapper = mount(HomeView, { props: { forceSample: false } })
    await flushPromises()

    expect(wrapper.text()).toContain('Weather unavailable')
    expect(wrapper.text()).toContain('HTTP 502')
    // Map and live aircraft remain completely operational
    expect(
      wrapper.find('[aria-label="Brussels Airport aircraft noise density map"]').exists(),
    ).toBe(true)
    expect(wrapper.text()).toContain('BEL777')
    wrapper.unmount()
  })

  it('falls back to bundled sample aircraft when OpenSky fails, keeping weather ready', async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('open-meteo.com')) {
        return new Response(JSON.stringify(MOCK_WEATHER_JSON), { status: 200 })
      }
      throw new TypeError('Network unreachable')
    })
    vi.stubGlobal('fetch', mockFetch)

    const wrapper = mount(HomeView, { props: { forceSample: false } })
    await flushPromises()

    expect(wrapper.text()).toContain('OpenSky unreachable — showing sample')
    expect(wrapper.text()).toContain('BEL214')
    expect(wrapper.text()).toContain('12.4')
    wrapper.unmount()
  })

  it('forces bundled sample without calling OpenSky when ?sample=1 / forceSample is active', async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('open-meteo.com')) {
        return new Response(JSON.stringify(MOCK_WEATHER_JSON), { status: 200 })
      }
      throw new Error(`OpenSky should not be fetched when sample is forced: ${url}`)
    })
    vi.stubGlobal('fetch', mockFetch)

    const wrapper = mount(HomeView, { props: { forceSample: true } })
    await flushPromises()

    expect(mockFetch).toHaveBeenCalledTimes(1)
    expect(String(mockFetch.mock.calls[0]?.[0])).toContain('open-meteo.com')
    expect(wrapper.text()).toContain('Forced sample via ?sample=1')
    expect(wrapper.text()).toContain('BEL214')
    wrapper.unmount()
  })

  it('keeps 30-second OpenSky polling opt-in (off by default, active only when toggled on)', async () => {
    vi.useFakeTimers()
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('open-meteo.com')) {
        return new Response(JSON.stringify(MOCK_WEATHER_JSON), { status: 200 })
      }
      return new Response(JSON.stringify(MOCK_OPENSKY_JSON), { status: 200 })
    })
    vi.stubGlobal('fetch', mockFetch)

    const wrapper = mount(HomeView, { props: { forceSample: false } })
    await flushPromises()

    const countOpenSky = () =>
      mockFetch.mock.calls.filter(([u]) => String(u).includes('opensky-network.org')).length
    expect(countOpenSky()).toBe(1)

    // Advance 60s with polling still off -> zero extra OpenSky calls
    await vi.advanceTimersByTimeAsync(60_000)
    await flushPromises()
    expect(countOpenSky()).toBe(1)

    // Enable the opt-in polling switch -> fetches immediately and again after 30s
    const toggle = wrapper.get('button[role="switch"]')
    await toggle.trigger('click')
    await flushPromises()
    expect(countOpenSky()).toBe(2)

    await vi.advanceTimersByTimeAsync(30_000)
    await flushPromises()
    expect(countOpenSky()).toBe(3)

    wrapper.unmount()
  })
})
