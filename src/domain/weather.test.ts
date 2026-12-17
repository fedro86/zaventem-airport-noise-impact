import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { FORECAST_DAYS, compassPoint, nextDays, skyFor } from '@/domain/weather'

const isoDate = fc
  .integer({ min: 0, max: 3650 })
  .map((n) => new Date(Date.UTC(2025, 0, 1) + n * 86_400_000).toISOString().slice(0, 10))

describe('nextDays', () => {
  test.prop([fc.uniqueArray(isoDate, { maxLength: 16 }), isoDate])(
    `never more than ${FORECAST_DAYS} days, all after today, in order`,
    (dates, today) => {
      const days = nextDays(
        dates.map((date) => ({ date })),
        today,
      )
      expect(days.length).toBeLessThanOrEqual(FORECAST_DAYS)
      days.forEach((day, i) => {
        expect(day.date > today).toBe(true)
        if (i > 0) expect(day.date > days[i - 1]!.date).toBe(true)
      })
      const later = dates.filter((d) => d > today).length
      expect(days.length).toBe(Math.min(FORECAST_DAYS, later))
    },
  )

  it('drops today and keeps the next three', () => {
    const days = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21'].map(
      (date) => ({ date }),
    )
    expect(nextDays(days, '2026-12-17').map((d) => d.date)).toEqual([
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ])
  })
})

describe('compassPoint', () => {
  test.prop([fc.integer({ min: -720, max: 720 })])('is the same a full turn later', (deg) => {
    expect(compassPoint(deg + 360)).toBe(compassPoint(deg))
  })

  it('names the reference directions', () => {
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(245)).toBe('WSW')
    expect(compassPoint(359)).toBe('N')
    expect(compassPoint(90)).toBe('E')
  })
})

describe('skyFor', () => {
  test.prop([fc.integer({ min: 0, max: 99 })])(
    'every code gets a label and a whole icon',
    (code) => {
      const sky = skyFor(code)
      expect(sky.label.length).toBeGreaterThan(0)
      expect(sky.icon).toMatch(/^i-lucide-[a-z-]+$/)
    },
  )

  it('reads the common codes', () => {
    expect(skyFor(0).label).toBe('Clear')
    expect(skyFor(63).label).toBe('Rain')
    expect(skyFor(null).label).toBe('Sky unknown')
  })
})
