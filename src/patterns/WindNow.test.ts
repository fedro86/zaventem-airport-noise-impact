// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WindNow from '@/patterns/WindNow.vue'
import { CALM_KT, HEADWIND_MARGIN_KT, MAX_TAILWIND_KT } from '@/domain/runwayHint'
import type { CurrentWind } from '@/domain/weather'

const wind = (over: Partial<CurrentWind> = {}): CurrentWind => ({
  time: '2026-12-17T14:15',
  fromDeg: 240,
  speedKt: 14,
  gustKt: 26,
  weatherCode: 3,
  ...over,
})

describe('WindNow', () => {
  it('shows direction, speed, gust, sky and the observation time', () => {
    const text = mount(WindNow, { props: { wind: wind() } }).text()
    expect(text).toContain('WSW 240°')
    expect(text).toContain('14 kt')
    expect(text).toContain('26 kt')
    expect(text).toContain('Overcast')
    expect(text).toContain('14:15 local time')
  })

  it('points the needle to where the wind comes from', () => {
    const wrapper = mount(WindNow, { props: { wind: wind() } })
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Wind from WSW (240°)')
    expect(wrapper.find('g[transform="rotate(240)"]').exists()).toBe(true)
  })

  it('shows the hint with the numbers and limits behind it', () => {
    const text = mount(WindNow, { props: { wind: wind({ fromDeg: 70, speedKt: 11 }) } }).text()
    expect(text).toContain('Wind favours runway 07')
    expect(text).toContain('25: 11.0 kt tailwind')
    expect(text).toContain(`limit ${MAX_TAILWIND_KT} kt`)
    expect(text).toContain(`margin ${HEADWIND_MARGIN_KT} kt`)
  })

  it('says why it stays on 25 in calm wind, and copes without gust or sky', () => {
    const text = mount(WindNow, {
      props: { wind: wind({ speedKt: CALM_KT - 1, gustKt: null, weatherCode: null }) },
    }).text()
    expect(text).toContain('Wind favours runway 25')
    expect(text).toContain(`Under ${CALM_KT} kt`)
    expect(text).toContain('—')
    expect(text).toContain('Sky unknown')
  })
})
