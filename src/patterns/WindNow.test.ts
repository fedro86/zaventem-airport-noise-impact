// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WindNow from '@/patterns/WindNow.vue'
import { skyFromCode } from '@/domain/weather'
import { runwayHint } from '@/domain/windRunway'

const render = (directionDeg: number, speedKt: number, gustKt: number | null) =>
  mount(WindNow, {
    props: {
      wind: { directionDeg, speedKt, gustKt, sky: skyFromCode(61), time: '2026-12-16T09:45' },
      hint: runwayHint(directionDeg, speedKt),
    },
  })

describe('WindNow', () => {
  it('shows direction, speed, gust, sky and the observation time', () => {
    const text = render(242, 12.4, 21.6).text()
    expect(text).toContain('WSW 242°')
    expect(text).toContain('12 kt')
    expect(text).toContain('22 kt')
    expect(text).toContain('Rain')
    expect(text).toContain('09:45')
  })

  it('says when the gust is not reported', () => {
    expect(render(242, 12, null).text()).toContain('not reported')
  })

  it('explains the runway hint: preferred, wind-driven and calm', () => {
    expect(render(242, 12, null).text()).toMatch(/Runway 25 holds: 12 kt headwind/)
    const easterly = render(70, 10, null).text()
    expect(easterly).toContain('Runway 07')
    expect(easterly).toContain('Flemish belt')
    expect(easterly).toMatch(/25 would have 10 kt tailwind/)
    expect(render(70, 2, null).text()).toContain('Wind under 3 kt')
  })
})
