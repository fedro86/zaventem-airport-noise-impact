import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { RUNWAYS } from '@/domain/airport'
import {
  CALM_KT,
  HEADWIND_MARGIN_KT,
  MAX_TAILWIND_KT,
  headwindKt,
  runwayHint,
} from '@/domain/runwayHint'

const direction = fc.integer({ min: 0, max: 359 })
const speed = fc.integer({ min: 0, max: 60 })

describe('headwindKt', () => {
  test.prop([direction, speed, direction])('never exceeds the wind speed', (from, kt, heading) => {
    expect(Math.abs(headwindKt(from, kt, heading))).toBeLessThanOrEqual(kt + 1e-9)
  })

  it('a wind straight down the runway is all headwind; from behind, all tailwind', () => {
    expect(headwindKt(244, 10, 244)).toBeCloseTo(10)
    expect(headwindKt(64, 10, 244)).toBeCloseTo(-10)
    expect(headwindKt(334, 10, 244)).toBeCloseTo(0)
  })
})

describe('runwayHint', () => {
  test.prop([direction, fc.integer({ min: 0, max: CALM_KT - 1 })])(
    `under CALM_KT it stays with 25`,
    (from, kt) => {
      expect(runwayHint(from, kt)).toMatchObject({ runway: '25', reason: 'calm' })
    },
  )

  test.prop([direction, fc.integer({ min: CALM_KT, max: 60 })])(
    '25 is kept exactly when its tailwind and the others’ extra headwind are within limits',
    (from, kt) => {
      const hint = runwayHint(from, kt)
      const h25 = hint.headwinds['25']
      const bestOther = Math.max(...RUNWAYS.map((r) => hint.headwinds[r.id]))
      const keep = -h25 <= MAX_TAILWIND_KT && bestOther - h25 <= HEADWIND_MARGIN_KT
      expect(hint.runway === '25').toBe(keep)
    },
  )

  test.prop([direction, speed])('when 25 is left, the most headwind wins', (from, kt) => {
    const hint = runwayHint(from, kt)
    if (hint.runway === '25') return
    for (const r of RUNWAYS)
      expect(hint.headwinds[hint.runway]).toBeGreaterThanOrEqual(hint.headwinds[r.id])
  })

  it('names its edges', () => {
    expect(runwayHint(64, 2).runway).toBe('25')
    expect(runwayHint(64, 3).runway).toBe('07')
    expect(runwayHint(244, 30).runway).toBe('25')
    expect(runwayHint(64, 20)).toMatchObject({ runway: '07', reason: 'tailwind' })
    expect(runwayHint(14, 20)).toMatchObject({ runway: '01', reason: 'tailwind' })
    expect(runwayHint(194, 20)).toMatchObject({ runway: '19', reason: 'headwind' })
  })
})
