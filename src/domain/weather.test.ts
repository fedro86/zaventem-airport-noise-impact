import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import {
  FORECAST_DAYS,
  KMH_PER_KT,
  compassPoint,
  dayLabel,
  daysAfter,
  skyFromWmo,
  toKnots,
} from '@/domain/weather'

describe('toKnots', () => {
  test.prop([fc.integer({ min: 0, max: 400 })])(
    'converts each unit back to the same speed',
    (kt) => {
      expect(toKnots(kt, 'kn')).toBe(kt)
      expect(toKnots(kt * KMH_PER_KT, 'km/h')).toBeCloseTo(kt, 9)
      expect(toKnots((kt * 1852) / 3600, 'm/s')).toBeCloseTo(kt, 9)
    },
  )

  test.prop([fc.integer({ min: 0, max: 400 })])('km/h is fewer knots, m/s more', (v) => {
    expect(toKnots(v, 'km/h')!).toBeLessThanOrEqual(v)
    expect(toKnots(v, 'm/s')!).toBeGreaterThanOrEqual(v)
  })

  it('names its edges', () => {
    expect(toKnots(1.852, 'km/h')).toBeCloseTo(1)
    expect(toKnots(10, 'furlongs')).toBeNull()
  })
})

describe('skyFromWmo', () => {
  test.prop([fc.integer({ min: 0, max: 99 })])('is a sky or nothing, never throws', (code) => {
    const sky = skyFromWmo(code)
    if (sky) expect(sky.label.length).toBeGreaterThan(0)
  })

  it('names its edges', () => {
    expect(skyFromWmo(0)?.kind).toBe('clear')
    expect(skyFromWmo(3)?.kind).toBe('cloudy')
    expect(skyFromWmo(61)?.kind).toBe('rain')
    expect(skyFromWmo(95)?.kind).toBe('storm')
    expect(skyFromWmo(null)).toBeNull()
    expect(skyFromWmo(-1)).toBeNull()
  })
})

describe('compassPoint', () => {
  test.prop([fc.integer({ min: -720, max: 720 })])('is the same a full turn later', (deg) => {
    expect(compassPoint(deg + 360)).toBe(compassPoint(deg))
  })

  it('names its edges', () => {
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(22)).toBe('N')
    expect(compassPoint(23)).toBe('NE')
    expect(compassPoint(244)).toBe('SW')
    expect(compassPoint(359)).toBe('N')
  })
})

const isoDate = fc
  .integer({ min: 0, max: 3000 })
  .map((d) => new Date(Date.UTC(2025, 0, 1) + d * 86_400_000).toISOString().slice(0, 10))

describe('daysAfter', () => {
  test.prop([fc.uniqueArray(isoDate, { maxLength: 10 }), isoDate])(
    'never includes today or the past, and at most FORECAST_DAYS',
    (dates, today) => {
      const picked = daysAfter(dates, today)
      expect(picked.length).toBeLessThanOrEqual(FORECAST_DAYS)
      for (const i of picked) expect(dates[i]! > today).toBe(true)
      const sorted = picked.map((i) => dates[i]!)
      expect([...sorted].sort()).toEqual(sorted)
    },
  )

  it('takes the next three local days, not today', () => {
    const dates = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21']
    expect(daysAfter(dates, '2026-12-17')).toEqual([1, 2, 3])
  })
})

describe('dayLabel', () => {
  test.prop([isoDate])('names a weekday and the day of the month', (date) => {
    expect(dayLabel(date)).toMatch(new RegExp(`^\\w{3} ${Number(date.slice(8))} \\w{3}$`))
  })

  it('names its edges', () => {
    expect(dayLabel('2026-12-18')).toBe('Fri 18 Dec')
    expect(dayLabel('2026-02-30')).toBe('2026-02-30')
    expect(dayLabel('soon')).toBe('soon')
  })
})
