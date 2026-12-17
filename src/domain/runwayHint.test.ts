/**
 * The runway hint, as properties over every wind (direction 0–359°, speed 0–60 kt), then the
 * named edges: the calm threshold, the tailwind limit and the headwind margin.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { RUNWAYS } from '@/domain/airport'
import {
  CALM_KT,
  HEADWIND_MARGIN_KT,
  MAX_TAILWIND_KT,
  explainHint,
  headwindKt,
  runwayHint,
} from '@/domain/runwayHint'

const direction = fc.integer({ min: 0, max: 359 })
const speed = fc.integer({ min: 0, max: 60 })

describe('runwayHint', () => {
  test.prop([direction, fc.integer({ min: 0, max: CALM_KT - 1 })])(
    'stays with 25 under the calm threshold',
    (dir, kt) => {
      expect(runwayHint(dir, kt).runway).toBe('25')
      expect(runwayHint(dir, kt).reason).toBe('calm')
    },
  )

  test.prop([direction, fc.integer({ min: CALM_KT, max: 60 })])(
    'keeps 25 exactly when its tailwind and the rival headwind are within limits',
    (dir, kt) => {
      const hint = runwayHint(dir, kt)
      const h25 = headwindKt(dir, kt, 245)
      const best = Math.max(
        ...RUNWAYS.filter((r) => r.id !== '25').map((r) => headwindKt(dir, kt, r.headingDeg)),
      )
      const keep = -h25 <= MAX_TAILWIND_KT && best - h25 <= HEADWIND_MARGIN_KT
      expect(hint.runway === '25').toBe(keep)
    },
  )

  test.prop([direction, speed])(
    'when it leaves 25, picks the runway with the most headwind',
    (dir, kt) => {
      const hint = runwayHint(dir, kt)
      if (hint.runway === '25') return
      const most = Math.max(...Object.values(hint.headwindKt))
      expect(hint.headwindKt[hint.runway]).toBeCloseTo(most, 9)
    },
  )

  test.prop([direction, speed])('does not depend on how the direction is written', (dir, kt) => {
    expect(runwayHint(dir + 360, kt).runway).toBe(runwayHint(dir, kt).runway)
  })

  test.prop([fc.integer({ min: 220, max: 310 }), speed])(
    'a wind nearer 25 than any other runway always keeps 25',
    (dir, kt) => {
      expect(runwayHint(dir, kt).runway).toBe('25')
    },
  )

  test.prop([direction, speed])('reports tailwind on 25 as minus its headwind', (dir, kt) => {
    const hint = runwayHint(dir, kt)
    expect(hint.tailwind25Kt).toBeCloseTo(-hint.headwindKt['25'], 9)
  })

  it('names the edges', () => {
    // Straight down 07 at 2 kt: calm, 25 kept despite the tailwind.
    expect(runwayHint(65, CALM_KT - 1)).toMatchObject({ runway: '25', reason: 'calm' })
    // Straight down 07 at the tailwind limit: 25 kept on tailwind, but the rival has 10 kt more.
    expect(runwayHint(65, MAX_TAILWIND_KT)).toMatchObject({ runway: '07', reason: 'headwind' })
    // A northerly 6 kt wind: tailwind on 25 is ~4.2 kt, but 01 gains well over the margin.
    expect(runwayHint(15, 6)).toMatchObject({ runway: '01', reason: 'headwind' })
    // An easterly at 20 kt: tailwind on 25 far over the limit.
    expect(runwayHint(65, 20)).toMatchObject({ runway: '07', reason: 'tailwind' })
    // Pure westerly: 25.
    expect(runwayHint(245, 25)).toMatchObject({ runway: '25', reason: 'preferred' })
    // At exactly the calm threshold the rule applies.
    expect(runwayHint(65, CALM_KT).reason).not.toBe('calm')
  })

  it('computes headwind as the wind component along the runway', () => {
    expect(headwindKt(245, 10, 245)).toBeCloseTo(10)
    expect(headwindKt(65, 10, 245)).toBeCloseTo(-10)
    expect(headwindKt(335, 10, 245)).toBeCloseTo(0)
  })

  test.prop([direction, speed])('explains every hint with the runway it names', (dir, kt) => {
    const hint = runwayHint(dir, kt)
    expect(explainHint(hint)).toContain(hint.runway)
  })

  it('shows the decimal near a threshold', () => {
    // Tailwind of about 4.96 kt on 25 reads 5.0 kt, not 5 kt over a limit of 5.
    expect(explainHint(runwayHint(65 + 7, 5))).toMatch(/\d\.\d kt/)
  })
})
