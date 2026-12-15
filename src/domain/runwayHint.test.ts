import { describe, expect, it } from 'vitest'
import { computeRunwayHint, crosswindComponentKt, headwindComponentKt } from '@/domain/runwayHint'
import {
  degreesToCardinal,
  kmhToKnots,
  metersToFeet,
  mphToKnots,
  msToKnots,
  toKnots,
} from '@/domain/units'

describe('units', () => {
  it('converts wind speeds cleanly into knots', () => {
    expect(kmhToKnots(18.52)).toBeCloseTo(10, 4)
    expect(msToKnots(5.14444)).toBeCloseTo(10, 4)
    expect(mphToKnots(11.50779)).toBeCloseTo(10, 4)
    expect(toKnots(14, 'kn')).toBe(14)
    expect(toKnots(37.04, 'km/h')).toBeCloseTo(20, 3)
    expect(toKnots(10.28888, 'm/s')).toBeCloseTo(20, 3)
    expect(toKnots(23.01558, 'mp/h')).toBeCloseTo(20, 3)
  })

  it('converts altitude and compass bearings', () => {
    expect(metersToFeet(1000)).toBeCloseTo(3280.84, 2)
    expect(degreesToCardinal(0)).toBe('N')
    expect(degreesToCardinal(70)).toBe('ENE')
    expect(degreesToCardinal(250)).toBe('WSW')
    expect(degreesToCardinal(360)).toBe('N')
  })
})

describe('computeRunwayHint', () => {
  it('stays with Runway 25 whenever wind speed is under 3 kt, even from 070°', () => {
    expect(computeRunwayHint(70, 0).runway).toBe('25')
    expect(computeRunwayHint(70, 2.9).runway).toBe('25')
    expect(computeRunwayHint(10, 2.5).runway).toBe('25')
  })

  it('selects Runway 25 for WSW headwind (departures toward Brussels)', () => {
    const hint = computeRunwayHint(250, 14)
    expect(hint.runway).toBe('25')
    expect(hint.group).toBe('25')
    expect(hint.tag).toBe('RWY 25')
    expect(hint.headwindKt).toBeCloseTo(14, 1)
    expect(hint.tailwindKt).toBe(0)
    expect(hint.corridor.toLowerCase()).toContain('brussels')
  })

  it('keeps Runway 25 when another runway has at most 2 kt of extra headwind and tailwind ≤ 5 kt', () => {
    // At 315° and 6 kt: hw25 = 6*cos(65°) = 2.54 kt, hw01 = 6*cos(55°) = 3.44 kt -> extra = 0.91 kt <= 2 kt
    const hint = computeRunwayHint(315, 6)
    expect(hint.runway).toBe('25')
    expect(hint.tailwindKt).toBe(0)
  })

  it('switches to Runway 01/19 when cross runway gains more than 2 kt extra headwind', () => {
    // At 330° and 10 kt: hw25 = 10*cos(80°) = 1.74 kt, hw01 = 10*cos(40°) = 7.66 kt -> extra = 5.92 kt > 2 kt
    const northHint = computeRunwayHint(330, 10)
    expect(northHint.runway).toBe('01')
    expect(northHint.group).toBe('01/19')

    // At 185° and 10 kt: hw19 = 9.96 kt vs hw25 = 4.23 kt -> extra = 5.73 kt > 2 kt
    const southHint = computeRunwayHint(185, 10)
    expect(southHint.runway).toBe('19')
    expect(southHint.group).toBe('01/19')
  })

  it('switches to Runway 07 when ENE wind exceeds the Runway 25 thresholds (eastern Flemish belt)', () => {
    const hint = computeRunwayHint(70, 10)
    expect(hint.runway).toBe('07')
    expect(hint.group).toBe('07')
    expect(hint.tag).toBe('RWY 07')
    expect(hint.headwindKt).toBeCloseTo(10, 1)
    expect(hint.corridor.toLowerCase()).toContain('flemish')
  })

  it('computes headwind and crosswind components accurately', () => {
    expect(headwindComponentKt(250, 20, 250)).toBeCloseTo(20, 4)
    expect(headwindComponentKt(70, 20, 250)).toBeCloseTo(-20, 4)
    expect(crosswindComponentKt(340, 20, 250)).toBeCloseTo(20, 4)
  })
})
