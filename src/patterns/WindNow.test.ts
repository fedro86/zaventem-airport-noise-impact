// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WindNow from '@/patterns/WindNow.vue'
import { CALM_KT, runwayHint } from '@/domain/runwayHint'
import type { CurrentWind } from '@/domain/traffic'

const wind = (directionDeg: number, speedKt: number, gustKt: number | null = 20): CurrentWind => ({
  time: '2026-12-17T14:15',
  directionDeg,
  speedKt,
  gustKt,
  sky: { kind: 'clear', label: 'Clear' },
  hint: runwayHint(directionDeg, speedKt),
})

describe('WindNow', () => {
  it('shows direction, speed, gust, sky, time and the runway hint', () => {
    const text = mount(WindNow, { props: { wind: wind(240, 12.4) } }).text()
    for (const part of ['WSW', '240°', '12', 'gusts 20 kt', 'Clear', '14:15', '25', 'Brussels'])
      expect(text).toContain(part)
  })

  it('points the needle to where the wind comes from', () => {
    const svg = mount(WindNow, { props: { wind: wind(70, 9) } }).get('svg')
    expect(svg.attributes('aria-label')).toBe('Wind from 70 degrees')
    expect(svg.find('.wind-compass__needle').attributes('transform')).toBe('rotate(70)')
  })

  it('names the eastern runway for an easterly, and stays with 25 when calm', () => {
    expect(mount(WindNow, { props: { wind: wind(70, 9) } }).text()).toContain('07')
    const calm = mount(WindNow, {
      props: { wind: { ...wind(70, CALM_KT - 1, null), sky: null } },
    }).text()
    expect(calm).toContain(`under ${CALM_KT} kt`)
    expect(calm).toContain('Not reported')
    expect(calm).not.toContain('gusts')
  })
})
