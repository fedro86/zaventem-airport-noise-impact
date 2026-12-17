/** Weather rules: properties over real ranges, then the named edges. */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { FORECAST_DAYS } from '@/domain/airport'
import { compassPoint, dominantWind, forecastDates, mpsToKt, skyFromCode } from '@/domain/weather'

const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

/** Signed difference between two directions, in -180..180. */
const angle = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180

describe('mpsToKt', () => {
  test.prop([ordered(0, 80)])('grows with the speed', ([low, high]) => {
    expect(mpsToKt(high)).toBeGreaterThanOrEqual(mpsToKt(low))
  })
  it('converts the named values', () => {
    expect(mpsToKt(0)).toBe(0)
    expect(mpsToKt(1)).toBeCloseTo(1.944, 3)
    expect(mpsToKt(10)).toBeCloseTo(19.44, 2)
  })
})

describe('compassPoint', () => {
  test.prop([fc.integer({ min: -720, max: 720 })])('ignores full turns', (deg) => {
    expect(compassPoint(deg + 360)).toBe(compassPoint(deg))
  })
  it('names the edges', () => {
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(11)).toBe('N')
    expect(compassPoint(12)).toBe('NNE')
    expect(compassPoint(245)).toBe('WSW')
    expect(compassPoint(359)).toBe('N')
  })
})

describe('dominantWind', () => {
  const sample = fc.record({
    directionDeg: fc.integer({ min: 0, max: 359 }),
    speedKt: fc.integer({ min: 1, max: 50 }),
  })

  test.prop([fc.array(sample, { minLength: 1, maxLength: 24 })])(
    'gives a direction in 0..360 and the mean speed',
    (samples) => {
      const wind = dominantWind(samples)!
      expect(wind.directionDeg).toBeGreaterThanOrEqual(0)
      expect(wind.directionDeg).toBeLessThan(360)
      const mean = samples.reduce((sum, s) => sum + s.speedKt, 0) / samples.length
      expect(wind.speedKt).toBeCloseTo(mean, 9)
    },
  )

  test.prop([sample, fc.integer({ min: 1, max: 24 })])(
    'a steady wind is its own dominant wind',
    (s, n) => {
      const wind = dominantWind(Array.from({ length: n }, () => s))!
      expect(Math.abs(angle(wind.directionDeg, s.directionDeg))).toBeLessThan(1e-6)
    },
  )

  it('averages across north, and is null without samples', () => {
    const wind = dominantWind([
      { directionDeg: 350, speedKt: 10 },
      { directionDeg: 10, speedKt: 10 },
    ])!
    expect(Math.abs(angle(wind.directionDeg, 0))).toBeLessThan(1e-6)
    expect(dominantWind([])).toBeNull()
  })
})

describe('skyFromCode', () => {
  test.prop([fc.integer({ min: -10, max: 120 })])('knows a code or returns null', (code) => {
    const sky = skyFromCode(code)
    if (sky) expect(sky.label.length).toBeGreaterThan(0)
  })
  it('names the main codes', () => {
    expect(skyFromCode(0)?.kind).toBe('clear')
    expect(skyFromCode(3)?.kind).toBe('overcast')
    expect(skyFromCode(63)?.kind).toBe('rain')
    expect(skyFromCode(95)?.kind).toBe('storm')
    expect(skyFromCode(42)).toBeNull()
  })
})

describe('forecastDates', () => {
  const day = fc.integer({ min: 1, max: 28 }).map((d) => `2026-12-${String(d).padStart(2, '0')}`)

  test.prop([fc.array(day, { maxLength: 20 }), day])(
    'gives at most the forecast days, all after today, sorted and unique',
    (dates, today) => {
      const days = forecastDates(dates, today)
      expect(days.length).toBeLessThanOrEqual(FORECAST_DAYS)
      expect(days.every((d) => d > today)).toBe(true)
      expect([...days].sort()).toEqual(days)
      expect(new Set(days).size).toBe(days.length)
    },
  )

  it('leaves today out', () => {
    expect(
      forecastDates(
        ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21'],
        '2026-12-17',
      ),
    ).toEqual(['2026-12-18', '2026-12-19', '2026-12-20'])
  })
})
