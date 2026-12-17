import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { isSpeedUnit, metresToFeet, mpsToFpm, toKnots, type SpeedUnit } from '@/domain/units'

const units: SpeedUnit[] = ['kn', 'km/h', 'm/s', 'mph']

/** Two ordered values in a real range: [low, high]. */
const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

describe('toKnots', () => {
  test.prop([fc.integer({ min: 0, max: 400 })])('knots stay knots', (kt) => {
    expect(toKnots(kt, 'kn')).toBe(kt)
  })

  test.prop([ordered(0, 400), fc.constantFrom(...units)])(
    'grows with the speed, in every unit',
    ([low, high], unit) => {
      expect(toKnots(high, unit)).toBeGreaterThanOrEqual(toKnots(low, unit))
    },
  )

  test.prop([fc.integer({ min: 1, max: 400 })])(
    'orders the units: a value in m/s is more knots than in mph, then km/h',
    (value) => {
      expect(toKnots(value, 'm/s')).toBeGreaterThan(toKnots(value, 'mph'))
      expect(toKnots(value, 'mph')).toBeGreaterThan(toKnots(value, 'km/h'))
    },
  )

  it('converts the reference values', () => {
    expect(toKnots(1.852, 'km/h')).toBeCloseTo(1)
    expect(toKnots(10, 'm/s')).toBeCloseTo(19.44, 2)
    expect(toKnots(23.0156, 'mph')).toBeCloseTo(20, 2)
  })

  it('recognises only the units it can convert', () => {
    expect(isSpeedUnit('km/h')).toBe(true)
    expect(isSpeedUnit('kmh')).toBe(false)
    expect(isSpeedUnit(undefined)).toBe(false)
  })
})

describe('metresToFeet and mpsToFpm', () => {
  test.prop([fc.integer({ min: 0, max: 15_000 })])('a foot is shorter than a metre', (m) => {
    expect(metresToFeet(m)).toBeGreaterThanOrEqual(m)
  })

  it('converts the reference values', () => {
    expect(metresToFeet(3048)).toBeCloseTo(10_000)
    expect(mpsToFpm(5.08)).toBeCloseTo(1000)
  })
})
