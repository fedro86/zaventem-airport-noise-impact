import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import {
  CALM_KT,
  HEADWIND_MARGIN_KT,
  MAX_TAILWIND_KT,
  headwind,
  runwayHint,
  type RunwayId,
} from '@/domain/runway'

const direction = fc.integer({ min: 0, max: 359 })
/** Wind speed in tenths of a knot, 0 to 60 kt. */
const speed = fc.integer({ min: 0, max: 600 }).map((tenths) => tenths / 10)
const OTHERS: RunwayId[] = ['07', '19', '01']

describe('headwind', () => {
  test.prop([direction, speed])('is never larger than the wind itself', (from, kt) => {
    expect(Math.abs(headwind(from, kt, 245))).toBeLessThanOrEqual(kt + 1e-9)
  })

  it('is the whole wind straight down the runway, the opposite from behind', () => {
    expect(headwind(245, 10, 245)).toBeCloseTo(10)
    expect(headwind(65, 10, 245)).toBeCloseTo(-10)
    expect(headwind(155, 10, 245)).toBeCloseTo(0)
  })
})

describe('runwayHint', () => {
  test.prop([direction, speed.filter((kt) => kt < CALM_KT)])(
    'stays with 25 under the calm threshold, whatever the direction',
    (from, kt) => {
      expect(runwayHint(from, kt)).toMatchObject({ runway: '25', reason: 'calm' })
    },
  )

  test.prop([direction, speed.filter((kt) => kt >= CALM_KT)])(
    'keeps 25 exactly when its tailwind and the others’ extra headwind are within the limits',
    (from, kt) => {
      const { runway, headwindKt } = runwayHint(from, kt)
      const within =
        -headwindKt['25'] <= MAX_TAILWIND_KT &&
        OTHERS.every((id) => headwindKt[id] - headwindKt['25'] <= HEADWIND_MARGIN_KT)
      expect(runway === '25').toBe(within)
    },
  )

  test.prop([direction, speed.filter((kt) => kt >= CALM_KT)])(
    'leaves 25 for the runway with the most headwind',
    (from, kt) => {
      const { runway, headwindKt } = runwayHint(from, kt)
      if (runway === '25') return
      for (const id of OTHERS) expect(headwindKt[runway]).toBeGreaterThanOrEqual(headwindKt[id])
    },
  )

  test.prop([fc.integer({ min: 0, max: 359 }), speed])(
    'gives the same hint for a direction and the same direction plus a full turn',
    (from, kt) => {
      expect(runwayHint(from + 360, kt).runway).toBe(runwayHint(from, kt).runway)
    },
  )

  it('names its edges', () => {
    // A westerly breeze: 25 into wind.
    expect(runwayHint(240, 12).runway).toBe('25')
    // Just under calm from the east: still 25.
    expect(runwayHint(65, CALM_KT - 0.1)).toMatchObject({ runway: '25', reason: 'calm' })
    // An easterly at the calm threshold: 07 gives far more headwind.
    expect(runwayHint(65, CALM_KT)).toMatchObject({ runway: '07', reason: 'headwind' })
    // A strong easterly: too much tailwind on 25.
    expect(runwayHint(65, 12)).toMatchObject({ runway: '07', reason: 'tailwind' })
    // A northerly: the cross runway 01.
    expect(runwayHint(15, 15).runway).toBe('01')
    // A southerly: 19.
    expect(runwayHint(195, 15).runway).toBe('19')
    // A wind along the 25 axis with the others well within the margin.
    expect(runwayHint(250, 30)).toMatchObject({ runway: '25', reason: 'preferred' })
  })
})
