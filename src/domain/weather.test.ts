/**
 * Weather rules: unit conversion to knots, compass points, WMO sky codes and the next three
 * local days without today.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import {
  FORECAST_DAYS,
  UNKNOWN_SKY,
  compassPoint,
  nextDays,
  skyFromCode,
  toKnots,
} from '@/domain/weather'

const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

const units = fc.constantFrom('kn', 'km/h', 'm/s', 'mph')

describe('toKnots', () => {
  test.prop([fc.integer({ min: 0, max: 200 })])('keeps knots as they are', (value) => {
    expect(toKnots(value, 'kn')).toBe(value)
  })

  test.prop([ordered(0, 300), units])('grows with the speed in any unit', ([low, high], unit) => {
    expect(toKnots(high, unit)!).toBeGreaterThanOrEqual(toKnots(low, unit)!)
  })

  test.prop([fc.integer({ min: 0, max: 300 })])('ranks units: m/s > mph > kn > km/h', (value) => {
    fc.pre(value > 0)
    expect(toKnots(value, 'm/s')!).toBeGreaterThan(toKnots(value, 'mph')!)
    expect(toKnots(value, 'mph')!).toBeLessThan(toKnots(value, 'kn')!)
    expect(toKnots(value, 'kn')!).toBeGreaterThan(toKnots(value, 'km/h')!)
  })

  it('converts the named references', () => {
    expect(toKnots(1.852, 'km/h')).toBeCloseTo(1)
    expect(toKnots(10, 'm/s')).toBeCloseTo(19.438, 3)
    expect(toKnots(10, 'mph')).toBeCloseTo(8.69, 2)
    expect(toKnots(5, ' KN ')).toBe(5)
  })

  it('refuses an unknown unit', () => {
    expect(toKnots(10, 'furlongs/fortnight')).toBeNull()
  })
})

describe('compassPoint', () => {
  test.prop([fc.integer({ min: -720, max: 720 })])('is the same every 360 degrees', (deg) => {
    expect(compassPoint(deg + 360)).toBe(compassPoint(deg))
  })

  it('names the cardinal points and the edges between sectors', () => {
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(90)).toBe('E')
    expect(compassPoint(245)).toBe('WSW')
    expect(compassPoint(354)).toBe('N')
    expect(compassPoint(11)).toBe('N')
    expect(compassPoint(12)).toBe('NNE')
  })
})

describe('skyFromCode', () => {
  test.prop([fc.option(fc.integer({ min: -10, max: 120 }))])(
    'always names a sky with an icon',
    (code) => {
      const sky = skyFromCode(code)
      expect(sky.label.length).toBeGreaterThan(0)
      expect(sky.icon).toMatch(/^i-lucide-[a-z-]+$/)
    },
  )

  it('reads the WMO groups', () => {
    expect(skyFromCode(0).label).toBe('Clear')
    expect(skyFromCode(63).label).toBe('Rain')
    expect(skyFromCode(null)).toBe(UNKNOWN_SKY)
    expect(skyFromCode(42)).toBe(UNKNOWN_SKY)
  })
})

describe('nextDays', () => {
  const day = (offset: number) => {
    const date = new Date(Date.UTC(2026, 11, 16 + offset))
    return { date: date.toISOString().slice(0, 10) }
  }

  test.prop([fc.uniqueArray(fc.integer({ min: -3, max: 10 }), { maxLength: 14 })])(
    'keeps at most three days, all after today, in order',
    (offsets) => {
      const today = day(0).date
      const result = nextDays(offsets.map(day), today)
      expect(result.length).toBeLessThanOrEqual(FORECAST_DAYS)
      for (const d of result) expect(d.date > today).toBe(true)
      expect(result.map((d) => d.date)).toEqual(result.map((d) => d.date).sort())
      const expected = offsets
        .filter((o) => o > 0)
        .sort((a, b) => a - b)
        .slice(0, 3)
      expect(result).toEqual(expected.map(day))
    },
  )

  it('drops today and keeps the next three', () => {
    expect(nextDays([0, 1, 2, 3, 4].map(day), day(0).date)).toEqual([1, 2, 3].map(day))
  })

  it('keeps fewer when the forecast is short, none when it is empty', () => {
    expect(nextDays([0, 1].map(day), day(0).date)).toEqual([day(1)])
    expect(nextDays([], day(0).date)).toEqual([])
  })
})
