/**
 * Weather rules as properties: conversions to knots, compass points, the next three local days.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { compassPoint, localDate, nextDayIndexes, skyFromCode, toKnots } from '@/domain/weather'

/** Two ordered values in a real range: [low, high]. */
const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

const units = fc.constantFrom('km/h', 'm/s', 'mph', 'kn')

describe('toKnots', () => {
  test.prop([ordered(0, 250), units])('grows with the speed, from 0', ([low, high], unit) => {
    expect(toKnots(0, unit)).toBe(0)
    expect(toKnots(high, unit)!).toBeGreaterThanOrEqual(toKnots(low, unit)!)
  })

  test.prop([fc.integer({ min: 0, max: 250 })])('agrees across units', (kmh) => {
    expect(toKnots(kmh, 'km/h')!).toBeCloseTo(toKnots(kmh / 3.6, 'm/s')!, 9)
  })

  it('converts the named units', () => {
    expect(toKnots(1.852, 'km/h')).toBeCloseTo(1)
    expect(toKnots(10, 'm/s')).toBeCloseTo(19.438, 3)
    expect(toKnots(10, 'mph')).toBeCloseTo(8.69, 2)
    expect(toKnots(12, 'kn')).toBe(12)
  })

  it('refuses an unknown unit or a non-number', () => {
    expect(toKnots(10, 'furlongs/fortnight')).toBeNull()
    expect(toKnots(Number.NaN, 'km/h')).toBeNull()
  })
})

describe('compassPoint', () => {
  test.prop([fc.integer({ min: -720, max: 720 })])('ignores whole turns', (deg) => {
    expect(compassPoint(deg + 360)).toBe(compassPoint(deg))
  })

  it('names the cardinal and the in-between points', () => {
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(359)).toBe('N')
    expect(compassPoint(245)).toBe('WSW')
    expect(compassPoint(90)).toBe('E')
    expect(compassPoint(-90)).toBe('W')
  })
})

describe('nextDayIndexes', () => {
  const day = fc.integer({ min: 1, max: 28 }).map((d) => `2026-12-${String(d).padStart(2, '0')}`)

  test.prop([fc.uniqueArray(day, { maxLength: 10 }).map((d) => d.sort()), day])(
    'gives at most three days, all after today, in order',
    (dates, today) => {
      const picked = nextDayIndexes(dates, today)
      expect(picked.length).toBeLessThanOrEqual(3)
      expect(picked.length).toBe(Math.min(3, dates.filter((d) => d > today).length))
      for (const i of picked) expect(dates[i]! > today).toBe(true)
      expect([...picked].sort((a, b) => a - b)).toEqual(picked)
    },
  )

  it('skips today and keeps the next three', () => {
    const dates = ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']
    expect(nextDayIndexes(dates, '2026-12-16')).toEqual([1, 2, 3])
    expect(nextDayIndexes(dates.slice(0, 3), '2026-12-16')).toEqual([1, 2])
  })

  it('reads the local date of a local time', () => {
    expect(localDate('2026-12-16T23:45')).toBe('2026-12-16')
  })
})

describe('skyFromCode', () => {
  it('names known codes and admits unknown ones', () => {
    expect(skyFromCode(3).label).toBe('Overcast')
    expect(skyFromCode(61).icon).toBe('i-lucide-cloud-rain')
    expect(skyFromCode(null).label).toBe('Sky not reported')
    expect(skyFromCode(42).label).toBe('Sky not reported')
  })
})
