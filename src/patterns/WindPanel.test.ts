// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WindPanel from '@/patterns/WindPanel.vue'
import { computeRunwayHint } from '@/domain/runwayHint'
import { describeWeatherCode } from '@/domain/weatherCodes'
import type { WeatherPayload } from '@/domain/types'

const READY_WEATHER: WeatherPayload = {
  fetchedAt: '2026-12-16T11:00:00Z',
  current: {
    observedAt: '2026-12-16T11:15',
    speedKt: 13.5,
    directionDeg: 250,
    gustKt: 21.0,
    sky: describeWeatherCode(2),
    runwayHint: computeRunwayHint(250, 13.5),
  },
  daily: [
    {
      date: '2026-12-17',
      sky: describeWeatherCode(61),
      windSpeedMaxKt: 16.0,
      windGustMaxKt: 25.0,
      windDirectionDominantDeg: 245,
      precipitationSumMm: 3.4,
      precipitationProbabilityMaxPct: 70,
      runwayHint: computeRunwayHint(245, 16.0),
    },
    {
      date: '2026-12-18',
      sky: describeWeatherCode(3),
      windSpeedMaxKt: 11.0,
      windGustMaxKt: 18.0,
      windDirectionDominantDeg: 70,
      precipitationSumMm: 0.0,
      precipitationProbabilityMaxPct: 15,
      runwayHint: computeRunwayHint(70, 11.0),
    },
    {
      date: '2026-12-19',
      sky: describeWeatherCode(0),
      windSpeedMaxKt: 9.0,
      windGustMaxKt: 14.0,
      windDirectionDominantDeg: 10,
      precipitationSumMm: 0.0,
      precipitationProbabilityMaxPct: 5,
      runwayHint: computeRunwayHint(10, 9.0),
    },
  ],
}

describe('WindPanel', () => {
  it('renders loading skeletons when loading', () => {
    const wrapper = mount(WindPanel, {
      props: { status: 'loading', weather: null },
    })
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
  })

  it('renders error alert and emits refresh on retry click', async () => {
    const wrapper = mount(WindPanel, {
      props: {
        status: 'error',
        weather: null,
        errorMessage: 'Open-Meteo responded with HTTP 503.',
      },
    })
    expect(wrapper.text()).toContain('Weather unavailable')
    expect(wrapper.text()).toContain('HTTP 503')

    const retryBtn = wrapper.findAll('button').find((b) => b.text().includes('Retry weather'))!
    await retryBtn.trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('renders empty state when status is empty', async () => {
    const wrapper = mount(WindPanel, {
      props: { status: 'empty', weather: null },
    })
    expect(wrapper.text()).toContain('No wind observations')
  })

  it('renders current wind in knots, compass, runway hint, and next 3 forecast days when ready', async () => {
    const wrapper = mount(WindPanel, {
      props: { status: 'ready', weather: READY_WEATHER },
    })
    expect(wrapper.text()).toContain('13.5')
    expect(wrapper.text()).toContain('G 21 kt')
    expect(wrapper.text()).toContain('Partly cloudy')
    expect(wrapper.text()).toContain('RWY 25')
    expect(wrapper.text()).toContain('RWY 07')
    expect(wrapper.text()).toContain('RWY 01')
    expect(wrapper.text()).toContain('3.4 mm')
    expect(wrapper.get('.wind-compass').attributes('aria-label')).toContain('250 degrees')
    expect(wrapper.findAll('.wind-panel__day')).toHaveLength(3)

    const refreshBtn = wrapper.get('button[aria-label="Refresh weather"]')
    await refreshBtn.trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('renders cleanly when given a partial payload (daily forecast without current observation)', () => {
    const wrapper = mount(WindPanel, {
      props: {
        status: 'ready',
        weather: { ...READY_WEATHER, current: null },
      },
    })
    expect(wrapper.text()).toContain('Current wind observation is missing')
    expect(wrapper.findAll('.wind-panel__day')).toHaveLength(3)
  })
})
