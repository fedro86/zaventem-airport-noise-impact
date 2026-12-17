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
  test.prop([direction, speed])('never exceeds the wind speed', (from, kt) => {
    for (const rwy of RUNWAYS)
      expect(Math.abs(headwindKt(from, kt, rwy.headingDeg))).toBeLessThanOrEqual(kt + 1e-9)
  })

  test.prop([direction, speed])('is the opposite on the opposite runway end', (from, kt) => {
    expect(headwindKt(from, kt, 245) + headwindKt(from, kt, 65)).toBeCloseTo(0)
  })
})

describe('runwayHint', () => {
  test.prop([direction, fc.integer({ min: 0, max: CALM_KT - 1 })])(
    `stays on 25 under ${CALM_KT} kt, from any direction`,
    (from, kt) => {
      expect(runwayHint(from, kt)).toMatchObject({ runway: '25', reason: 'calm' })
    },
  )

  test.prop([direction, fc.integer({ min: CALM_KT, max: 60 })])(
    'keeps 25 exactly when its tailwind and the others’ extra headwind are within the limits',
    (from, kt) => {
      const hint = runwayHint(from, kt)
      const within =
        -hint.headwindKt['25'] <= MAX_TAILWIND_KT && hint.bestOther.extraKt <= HEADWIND_MARGIN_KT
      expect(hint.runway === '25').toBe(within)
    },
  )

  test.prop([direction, fc.integer({ min: CALM_KT, max: 60 })])(
    'otherwise names the runway with the most headwind',
    (from, kt) => {
      const hint = runwayHint(from, kt)
      if (hint.runway === '25') return
      const most = Math.max(...Object.values(hint.headwindKt))
      expect(hint.headwindKt[hint.runway]).toBeCloseTo(most)
      expect(hint.headwindKt[hint.runway]).toBeGreaterThan(0)
    },
  )

  it('names the edges', () => {
    // A south-westerly: 25 straight into the wind.
    expect(runwayHint(245, 15)).toMatchObject({ runway: '25', reason: 'preferred' })
    // An easterly of 12 kt: 12 kt of tailwind on 25.
    expect(runwayHint(65, 12)).toMatchObject({ runway: '07', reason: 'tailwind' })
    // From 220°: 19 gets as much headwind as 25, no more than the margin: 25 stays.
    expect(runwayHint(220, 10)).toMatchObject({ runway: '25', reason: 'preferred' })
    // From 340° at 10 kt: 25 has under 1 kt of tailwind, 01 much more headwind.
    expect(runwayHint(340, 10)).toMatchObject({ runway: '01', reason: 'headwind' })
    // Just under calm from the east: still 25.
    expect(runwayHint(65, CALM_KT - 0.1)).toMatchObject({ runway: '25', reason: 'calm' })
  })
})
