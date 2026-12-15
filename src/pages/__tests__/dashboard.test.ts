import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import DashboardPage from '../index.vue'

// Mock Leaflet so NoiseMap mounts cleanly in jsdom without requiring WebGL/canvas or external tiles
vi.mock('leaflet', () => {
  class MockLayer {
    _map: unknown = null
    addTo(map: unknown) {
      this._map = map
      return this
    }
    remove() {
      this._map = null
      return this
    }
    onAdd() {
      return this
    }
    onRemove() {
      return this
    }
  }

  const createLayerGroup = () => ({
    addTo: vi.fn().mockReturnThis(),
    clearLayers: vi.fn().mockReturnThis(),
    remove: vi.fn().mockReturnThis()
  })

  const createFeatureLayer = () => ({
    addTo: vi.fn().mockReturnThis(),
    remove: vi.fn().mockReturnThis(),
    bindTooltip: vi.fn().mockReturnThis(),
    bindPopup: vi.fn().mockReturnThis(),
    openPopup: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    getLatLng: vi.fn(() => ({ lat: 50.9014, lng: 4.4844 }))
  })

  const createMap = () => ({
    setView: vi.fn().mockReturnThis(),
    panTo: vi.fn().mockReturnThis(),
    remove: vi.fn(),
    on: vi.fn().mockReturnThis(),
    off: vi.fn().mockReturnThis(),
    getPane: vi.fn(() => document.createElement('div')),
    getSize: vi.fn(() => ({ x: 800, y: 600 })),
    getCenter: vi.fn(() => ({ lat: 50.9014, lng: 4.4844 })),
    getZoom: vi.fn(() => 11),
    containerPointToLayerPoint: vi.fn(() => ({ x: 0, y: 0 })),
    latLngToContainerPoint: vi.fn(() => ({ x: 400, y: 300 }))
  })

  const leafletMock = {
    Layer: MockLayer,
    map: vi.fn(() => createMap()),
    tileLayer: vi.fn(() => createFeatureLayer()),
    geoJSON: vi.fn(() => createFeatureLayer()),
    layerGroup: vi.fn(() => createLayerGroup()),
    polyline: vi.fn(() => createFeatureLayer()),
    marker: vi.fn(() => createFeatureLayer()),
    divIcon: vi.fn((opts: unknown) => opts),
    DomUtil: {
      create: vi.fn((tag: string, className: string) => {
        const el = document.createElement(tag)
        el.className = className
        return el
      }),
      setPosition: vi.fn()
    }
  }

  return {
    default: leafletMock,
    ...leafletMock
  }
})

const VALID_OPEN_METEO_PAYLOAD = {
  timezone: 'Europe/Brussels',
  current_units: { wind_speed_10m: 'kn', wind_gusts_10m: 'kn' },
  current: {
    time: '2026-12-16T11:00',
    wind_speed_10m: 11,
    wind_gusts_10m: 17,
    wind_direction_10m: 245,
    weather_code: 2
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn' },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
    weather_code: [2, 61, 3, 0],
    wind_speed_10m_max: [12, 14, 10, 2],
    wind_gusts_10m_max: [19, 24, 17, 4],
    wind_direction_10m_dominant: [248, 70, 195, 70],
    precipitation_sum: [0.0, 6.2, 0.4, 0.0],
    precipitation_probability_max: [15, 80, 30, 5]
  }
}

const VALID_OPENSKY_PAYLOAD = {
  time: 1734343200,
  states: [
    [
      '44ccc1',
      'BEL247 ',
      'Belgium',
      1734343198,
      1734343199,
      4.455,
      50.894,
      320,
      false,
      80,
      248,
      10,
      null,
      340,
      '1000',
      false,
      0,
      4
    ]
  ]
}

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  })
}

describe('Zaventem Dashboard rendering states', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('renders the scaffold and loading states while requests are pending', async () => {
    const pendingFetch = vi.fn<typeof fetch>(() => new Promise(() => {}))
    vi.stubGlobal('fetch', pendingFetch)

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.find('[data-testid="dashboard-scaffold"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="leaflet-map-container"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="map-legend"]').text()).toContain('not a regulatory')
    expect(wrapper.get('[data-testid="noise-table-disclaimer"]').text()).toContain('not acoustic measurements')
    expect(wrapper.find('[data-testid="weather-loading"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="aircraft-loading"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="polling-toggle-btn"]').text()).toContain('OFF')

    wrapper.unmount()
  })

  it('renders ready states with compass needle, runway hint, 3-day forecast, and live aircraft', async () => {
    const mockFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input)
      if (url.includes('open-meteo.com')) {
        return makeJsonResponse(VALID_OPEN_METEO_PAYLOAD)
      }
      if (url.includes('opensky-network.org')) {
        return makeJsonResponse(VALID_OPENSKY_PAYLOAD)
      }
      throw new Error(`Unexpected URL: ${url}`)
    })
    vi.stubGlobal('fetch', mockFetch)

    const wrapper = mount(DashboardPage)
    await flushPromises()

    // Weather ready state
    expect(wrapper.find('[data-testid="weather-ready"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="current-wind-speed"]').text()).toContain('11 kt')
    expect(wrapper.get('[data-testid="current-runway-tag"]').text()).toContain('RWY 25')
    expect(wrapper.get('[data-testid="wind-compass-needle"]').attributes('transform')).toBe(
      'rotate(245 50 50)'
    )
    const forecastItems = wrapper.findAll('[data-testid="forecast-day-item"]')
    expect(forecastItems).toHaveLength(3)
    expect(forecastItems[0]!.text()).toContain('RWY 07')
    expect(forecastItems[1]!.text()).toContain('RWY 19 (01/19)')
    expect(forecastItems[2]!.text()).toContain('RWY 25')

    // Aircraft live ready state
    expect(wrapper.get('[data-testid="aircraft-source-badge"]').text()).toBe('LIVE')
    expect(wrapper.find('[data-testid="aircraft-ready"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-testid="aircraft-row"]')).toHaveLength(1)
    expect(wrapper.get('[data-testid="aircraft-ready"]').text()).toContain('BEL247')

    // Weather refresh action calls Open-Meteo again
    const weatherCallsBefore = mockFetch.mock.calls.filter(c =>
      String(c[0]).includes('open-meteo.com')
    ).length
    await wrapper.get('[data-testid="weather-refresh-btn"]').trigger('click')
    await flushPromises()
    const weatherCallsAfter = mockFetch.mock.calls.filter(c =>
      String(c[0]).includes('open-meteo.com')
    ).length
    expect(weatherCallsAfter).toBe(weatherCallsBefore + 1)

    wrapper.unmount()
  })

  it('keeps errors inside their panels and falls back to bundled sample tracks when OpenSky fails', async () => {
    const failingFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input)
      if (url.includes('open-meteo.com')) {
        return new Response('Server error', { status: 500, statusText: 'Internal Server Error' })
      }
      throw new TypeError('Network unavailable')
    })
    vi.stubGlobal('fetch', failingFetch)

    const wrapper = mount(DashboardPage)
    await flushPromises()

    // Map stays mounted
    expect(wrapper.find('[data-testid="leaflet-map-container"]').exists()).toBe(true)

    // Weather error stays inside weather panel
    expect(wrapper.find('[data-testid="weather-error"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="weather-error"]').text()).toContain('500')

    // OpenSky error shows notice AND falls back to bundled sample aircraft
    expect(wrapper.find('[data-testid="aircraft-error"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="aircraft-error"]').text()).toContain('bundled EBBR sample')
    expect(wrapper.get('[data-testid="aircraft-source-badge"]').text()).toBe('SAMPLE')
    expect(wrapper.findAll('[data-testid="aircraft-row"]').length).toBeGreaterThan(5)

    wrapper.unmount()
  })

  it('renders clear empty states when upstream APIs return empty payloads', async () => {
    const emptyFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input)
      if (url.includes('open-meteo.com')) {
        return makeJsonResponse({})
      }
      return makeJsonResponse({ time: 1734343200, states: [] })
    })
    vi.stubGlobal('fetch', emptyFetch)

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.find('[data-testid="weather-empty"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="aircraft-empty"]').exists()).toBe(true)

    wrapper.unmount()
  })

  it('forces bundled sample mode without calling OpenSky when ?sample=1 is present', async () => {
    window.history.replaceState({}, '', '/?sample=1')

    const mockFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input)
      if (url.includes('open-meteo.com')) {
        return makeJsonResponse(VALID_OPEN_METEO_PAYLOAD)
      }
      throw new Error('OpenSky should not be called when ?sample=1 is set')
    })
    vi.stubGlobal('fetch', mockFetch)

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.get('[data-testid="aircraft-source-badge"]').text()).toContain('?sample=1')
    expect(wrapper.findAll('[data-testid="aircraft-row"]').length).toBeGreaterThan(5)
    expect(mockFetch.mock.calls.some(c => String(c[0]).includes('opensky-network.org'))).toBe(false)

    wrapper.unmount()
  })
})
