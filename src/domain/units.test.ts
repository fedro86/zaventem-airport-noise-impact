import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { KMH_PER_KT, metresToFeet, speedUnit, toKnots, type SpeedUnit } from '@/domain/units'

const units: SpeedUnit[] = ['kn', 'kmh', 'ms', 'mph']
const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

describe('toKnots', () => {
  test.prop([ordered(0, 400), fc.constantFrom(...units)])(
    'grows with the value, in every unit',
    ([low, high], unit) => {
      expect(toKnots(high, unit)).toBeGreaterThanOrEqual(toKnots(low, unit))
    },
  )

  test.prop([fc.integer({ min: 0, max: 400 })])(
    'gives more knots for the same number in a bigger unit',
    (value) => {
      // 1 kn > 1 mph > 1 km/h and 1 m/s > 1 kn, so the same number means different speeds.
      expect(toKnots(value, 'ms')).toBeGreaterThanOrEqual(toKnots(value, 'kn'))
      expect(toKnots(value, 'kn')).toBeGreaterThanOrEqual(toKnots(value, 'mph'))
      expect(toKnots(value, 'mph')).toBeGreaterThanOrEqual(toKnots(value, 'kmh'))
    },
  )

  it('converts the named references', () => {
    expect(toKnots(10, 'kn')).toBe(10)
    expect(toKnots(KMH_PER_KT * 10, 'kmh')).toBeCloseTo(10)
    expect(toKnots(100, 'kmh')).toBeCloseTo(54, 0)
    expect(toKnots(10, 'ms')).toBeCloseTo(19.44, 2)
    expect(toKnots(10, 'mph')).toBeCloseTo(8.69, 2)
  })
})

describe('speedUnit', () => {
  test.prop([fc.string()])('returns a known unit or nothing', (text) => {
    const unit = speedUnit(text)
    expect(unit === undefined || units.includes(unit)).toBe(true)
  })

  it('reads the ways APIs write units', () => {
    expect(speedUnit('kn')).toBe('kn')
    expect(speedUnit('km/h')).toBe('kmh')
    expect(speedUnit('m/s')).toBe('ms')
    expect(speedUnit('mp/h')).toBe('mph')
    expect(speedUnit('furlongs')).toBeUndefined()
  })
})

describe('metresToFeet', () => {
  test.prop([ordered(0, 15000)])('grows with altitude', ([low, high]) => {
    expect(metresToFeet(high)).toBeGreaterThanOrEqual(metresToFeet(low))
  })

  it('converts a reference altitude', () => {
    expect(metresToFeet(304.8)).toBeCloseTo(1000)
  })
})
