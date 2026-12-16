/**
 * The runway hint, as stated: 25 is kept with at most 5 kt of tailwind and no other runway
 * more than 2 kt better in headwind; under 3 kt it stays on 25; otherwise the most headwind.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import {
  CALM_BELOW_KT,
  HEADWIND_MARGIN_KT,
  MAX_TAILWIND_KT,
  RUNWAYS,
  headwindKt,
  runwayHint,
} from '@/domain/windRunway'

const directions = fc.integer({ min: 0, max: 359 })
/** Wind speed in tenths of a knot, 0–60 kt. */
const speeds = fc.integer({ min: 0, max: 600 }).map((tenths) => tenths / 10)

describe('headwindKt', () => {
  test.prop([directions, speeds])('never exceeds the wind speed', (from, speed) => {
    for (const r of RUNWAYS)
      expect(Math.abs(headwindKt(from, speed, r.headingDeg))).toBeLessThanOrEqual(speed + 1e-9)
  })

  it('is the full speed straight down the runway and a tailwind from behind', () => {
    expect(headwindKt(245, 10, 245)).toBeCloseTo(10)
    expect(headwindKt(65, 10, 245)).toBeCloseTo(-10)
    expect(headwindKt(335, 10, 245)).toBeCloseTo(0)
  })
})

describe('runwayHint', () => {
  test.prop([directions, fc.integer({ min: 0, max: 29 }).map((t) => t / 10)])(
    'under 3 kt the hint stays on 25',
    (from, speed) => {
      expect(runwayHint(from, speed)).toMatchObject({ runway: { id: '25' }, reason: 'calm' })
    },
  )

  test.prop([directions, speeds])('25 is kept exactly when the rule allows it', (from, speed) => {
    fc.pre(speed >= CALM_BELOW_KT)
    const hint = runwayHint(from, speed)
    const h = hint.headwinds
    const allowed =
      -h['25'] <= MAX_TAILWIND_KT &&
      RUNWAYS.every((r) => r.id === '25' || h[r.id] <= h['25'] + HEADWIND_MARGIN_KT)
    expect(hint.runway.id === '25').toBe(allowed)
  })

  test.prop([directions, speeds])(
    'another runway is the one with the most headwind',
    (from, speed) => {
      const hint = runwayHint(from, speed)
      fc.pre(hint.reason === 'wind')
      for (const r of RUNWAYS)
        expect(hint.headwinds[hint.runway.id]).toBeGreaterThanOrEqual(hint.headwinds[r.id])
    },
  )

  test.prop([directions, speeds])('the direction is read modulo 360', (from, speed) => {
    expect(runwayHint(from + 360, speed).runway.id).toBe(runwayHint(from, speed).runway.id)
  })

  it('names the edges of the rule', () => {
    // Straight westerly: 25.
    expect(runwayHint(245, 20).runway.id).toBe('25')
    // Straight easterly, 5 kt: exactly 5 kt of tailwind, but 07 gets 10 kt more headwind.
    expect(runwayHint(65, 5).runway.id).toBe('07')
    // Easterly, 2.9 kt: calm, 25.
    expect(runwayHint(65, 2.9).runway.id).toBe('25')
    // Northerly 12 kt: 25 has a tailwind of about 7.7 kt: cross runway 01.
    expect(runwayHint(10, 12).runway.id).toBe('01')
    // Southerly 15 kt: 19 has ~14.8 kt headwind against ~9.6 on 25: 19.
    expect(runwayHint(200, 15).runway.id).toBe('19')
    // West-north-westerly 8 kt: 25 gets ~5.7 kt of headwind, 01 only ~0.7: kept on 25.
    expect(runwayHint(290, 8).runway.id).toBe('25')
    // North-westerly 8 kt: 01 gets ~4.6 kt, more than 2 kt over 25's ~2.1: 01.
    expect(runwayHint(320, 8).runway.id).toBe('01')
  })

  it('uses the cross-runway tag for 01 and 19', () => {
    expect(runwayHint(15, 20).runway.tag).toBe('01/19')
    expect(runwayHint(195, 30).runway.tag).toBe('01/19')
  })
})
