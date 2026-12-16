/**
 * The runway hint's rule, as properties over every direction and speed, then the named edges:
 * calm under 3 kt, 5 kt of tailwind on 25, 2 kt of extra headwind elsewhere.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { RUNWAYS } from '@/domain/airport'
import { headwind, runwayHint } from '@/domain/runwayHint'

const direction = fc.integer({ min: 0, max: 359 })
/** Wind speeds in tenths of a knot, 0–60 kt. */
const speed = fc.integer({ min: 0, max: 600 }).map((v) => v / 10)

describe('runwayHint', () => {
  test.prop([direction, fc.integer({ min: 0, max: 29 }).map((v) => v / 10)])(
    'stays with 25 under 3 kt',
    (from, kt) => {
      expect(runwayHint(from, kt)).toMatchObject({ runway: '25', reason: 'calm' })
    },
  )

  test.prop([direction, speed])('keeps 25 exactly when the rule allows it', (from, kt) => {
    const hint = runwayHint(from, kt)
    const h = hint.headwinds
    const allowed =
      kt < 3 || (-h['25'] <= 5 && RUNWAYS.every((r) => r === '25' || h[r] - h['25'] <= 2))
    expect(hint.runway === '25').toBe(allowed)
  })

  test.prop([direction, speed])('otherwise picks the runway with the most headwind', (from, kt) => {
    const hint = runwayHint(from, kt)
    if (hint.reason !== 'wind') return
    for (const r of RUNWAYS)
      expect(hint.headwinds[hint.runway]).toBeGreaterThanOrEqual(hint.headwinds[r])
  })

  test.prop([direction, speed])('direction and direction + 360 give the same hint', (from, kt) => {
    expect(runwayHint(from + 360, kt).runway).toBe(runwayHint(from, kt).runway)
  })

  it('keeps 25 in a westerly, and in a light easterly tailwind with no better runway', () => {
    expect(runwayHint(245, 20).runway).toBe('25')
    expect(runwayHint(250, 40).runway).toBe('25')
  })

  it('switches to 07 in an easterly of more than 5 kt', () => {
    expect(runwayHint(65, 8)).toMatchObject({ runway: '07', reason: 'wind' })
  })

  it('switches to 07 when it has more than 2 kt of extra headwind, even with little tailwind on 25', () => {
    // 3 kt from 065: 3 kt tailwind on 25 (allowed) but 6 kt more headwind on 07.
    expect(runwayHint(65, 3).runway).toBe('07')
  })

  it('takes the cross runway in a strong northerly or southerly', () => {
    expect(runwayHint(10, 20).runway).toBe('01')
    expect(runwayHint(170, 20).runway).toBe('19')
  })

  it('keeps 25 when the best other runway gains exactly 2 kt or less', () => {
    expect(runwayHint(300, 3)).toMatchObject({ runway: '25', reason: 'preferential' })
  })

  it('computes headwind and tailwind components', () => {
    expect(headwind(10, 245, 245)).toBeCloseTo(10)
    expect(headwind(10, 65, 245)).toBeCloseTo(-10)
    expect(headwind(10, 155, 245)).toBeCloseTo(0)
  })
})
