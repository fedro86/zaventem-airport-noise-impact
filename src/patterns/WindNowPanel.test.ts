// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WindNowPanel from '@/patterns/WindNowPanel.vue'
import ForecastPanel from '@/patterns/ForecastPanel.vue'
import { runwayHint } from '@/domain/runway'
import type { CurrentWind, DayForecast } from '@/domain/weather'

const wind: CurrentWind = {
  time: '2026-12-15T23:00',
  directionDeg: 210,
  speedKt: 11.7,
  gustKt: 22,
  sky: { label: 'Overcast', icon: 'i-lucide-cloud' },
  runway: runwayHint(210, 11.7),
}

describe('WindNowPanel', () => {
  it('renders the ready state: speed, direction, gust, sky, time and runway hint', () => {
    const wrapper = mount(WindNowPanel, { props: { status: 'ready', wind } })
    const text = wrapper.text()
    expect(text).toContain('12 kt')
    expect(text).toContain('From SW · 210°')
    expect(text).toContain('Gusts 22 kt')
    expect(text).toContain('Overcast')
    expect(text).toContain('Model time 23:00 local, 15 Dec')
    expect(text).toContain('Runway 25')
    expect(text).toContain('Brussels (west)')
    expect(wrapper.get('svg.compass').attributes('aria-label')).toBe('Wind from 210 degrees')
  })

  it('points the needle to where the wind comes from', () => {
    const wrapper = mount(WindNowPanel, { props: { status: 'ready', wind } })
    expect(wrapper.get('.compass__needle').attributes('transform')).toBe('rotate(210)')
  })

  it('shows a partial observation without a needle or hint', () => {
    const wrapper = mount(WindNowPanel, {
      props: {
        status: 'ready',
        wind: { ...wind, directionDeg: null, speedKt: null, runway: null, sky: null },
      },
    })
    expect(wrapper.text()).toContain('—')
    expect(wrapper.text()).toContain('Direction unknown')
    expect(wrapper.find('.compass__needle').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Runway')
  })

  it('renders loading, error and empty states inside the panel', async () => {
    const loading = mount(WindNowPanel, { props: { status: 'loading', wind: null } })
    expect(loading.get('section').attributes('aria-busy')).toBe('true')

    const error = mount(WindNowPanel, {
      props: { status: 'error', wind: null, errorMessage: 'No answer after 10 s.' },
    })
    expect(error.get('[role="alert"]').text()).toContain('No answer after 10 s.')
    await error
      .findAll('button')
      .find((b) => b.text() === 'Retry')!
      .trigger('click')
    expect(error.emitted('refresh')).toHaveLength(1)

    const empty = mount(WindNowPanel, { props: { status: 'empty', wind: null } })
    expect(empty.text()).toContain('No current wind')
  })

  it('emits refresh from the header button', async () => {
    const wrapper = mount(WindNowPanel, { props: { status: 'ready', wind } })
    await wrapper.get('button[aria-label="Refresh weather"]').trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })
})

describe('ForecastPanel', () => {
  const days: DayForecast[] = [
    {
      date: '2026-12-16',
      dominantDirectionDeg: 225,
      maxSpeedKt: 13,
      maxGustKt: 23.3,
      sky: { label: 'Overcast', icon: 'i-lucide-cloud' },
      precipitationMm: 0,
      runway: runwayHint(225, 13),
    },
    {
      date: '2026-12-17',
      dominantDirectionDeg: 70,
      maxSpeedKt: 12,
      maxGustKt: 20,
      sky: null,
      precipitationMm: 4.8,
      runway: runwayHint(70, 12),
    },
    {
      date: '2026-12-18',
      dominantDirectionDeg: null,
      maxSpeedKt: null,
      maxGustKt: null,
      sky: null,
      precipitationMm: null,
      runway: null,
    },
  ]

  it('lists each day with wind, gust, rain and runway tag', () => {
    const wrapper = mount(ForecastPanel, { props: { status: 'ready', days } })
    const rows = wrapper.findAll('li')
    expect(rows).toHaveLength(3)
    expect(rows[0]!.text()).toContain('Wed 16')
    expect(rows[0]!.text()).toContain('SW 13')
    expect(rows[0]!.text()).toContain('gust 23 kt')
    expect(rows[0]!.text()).toContain('0.0 mm')
    expect(rows[0]!.text()).toContain('25')
    expect(rows[1]!.text()).toContain('Thu 17')
    expect(rows[1]!.text()).toContain('07')
    expect(rows[2]!.text()).toContain('?')
  })

  it('renders loading, error (with retry) and empty states', async () => {
    expect(
      mount(ForecastPanel, { props: { status: 'loading', days: [] } })
        .find('li')
        .exists(),
    ).toBe(false)
    const error = mount(ForecastPanel, {
      props: { status: 'error', days: [], errorMessage: 'HTTP 500' },
    })
    expect(error.text()).toContain('HTTP 500')
    await error
      .findAll('button')
      .find((b) => b.text() === 'Retry')!
      .trigger('click')
    expect(error.emitted('retry')).toHaveLength(1)
    expect(mount(ForecastPanel, { props: { status: 'empty', days: [] } }).text()).toContain(
      'No forecast days',
    )
  })
})
