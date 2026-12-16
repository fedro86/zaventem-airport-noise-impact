import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { FORECAST_DAYS, compassPoint, nextDays, skyOf } from '@/domain/weather'

/** A local date `YYYY-MM-DD` in 2026, from a day number. */
const dateOf = (n: number) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10)
const day = fc.integer({ min: 0, max: 364 })

describe('nextDays', () => {
  test.prop([fc.uniqueArray(day, { maxLength: 10 }), day])(
    'never more than three days, none of them today or before, in order',
    (numbers, todayN) => {
      const today = dateOf(todayN)
      const days = numbers.map((n) => ({ date: dateOf(n) }))
      const shown = nextDays(days, today)
      expect(shown.length).toBeLessThanOrEqual(FORECAST_DAYS)
      for (const d of shown) expect(d.date > today).toBe(true)
      expect(shown.map((d) => d.date)).toEqual(shown.map((d) => d.date).sort())
      // It takes the earliest ones: no skipped day after today.
      const later = days.filter((d) => d.date > today).length
      expect(shown.length).toBe(Math.min(FORECAST_DAYS, later))
    },
  )

  it('drops today from a four-day answer', () => {
    const days = ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'].map((date) => ({ date }))
    expect(nextDays(days, '2026-12-16').map((d) => d.date)).toEqual([
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
    ])
    expect(nextDays([], '2026-12-16')).toEqual([])
  })
})

describe('compassPoint', () => {
  test.prop([fc.integer({ min: -720, max: 720 })])('wraps a full turn', (deg) => {
    expect(compassPoint(deg + 360)).toBe(compassPoint(deg))
  })

  it('names the cardinal points and their edges', () => {
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(90)).toBe('E')
    expect(compassPoint(245)).toBe('WSW')
    expect(compassPoint(348.75)).toBe('N')
    expect(compassPoint(348.7)).toBe('NNW')
  })
})

describe('skyOf', () => {
  test.prop([fc.option(fc.integer({ min: -10, max: 120 }))])('always names a sky', (code) => {
    expect(skyOf(code).label.length).toBeGreaterThan(0)
  })

  it('reads the WMO groups', () => {
    expect(skyOf(0).kind).toBe('clear')
    expect(skyOf(3).kind).toBe('cloudy')
    expect(skyOf(63).kind).toBe('rain')
    expect(skyOf(95).kind).toBe('thunder')
    expect(skyOf(null).kind).toBe('unknown')
    expect(skyOf(42).kind).toBe('unknown')
  })
})
