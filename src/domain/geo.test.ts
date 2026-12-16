/**
 * Properties of the geometry helpers over the study window around Brussels.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { destinationPoint, distanceMeters, normalizeDegrees } from '@/domain/geo'

/** A point in and around the study window, in micro-degrees drawn as integers. */
const point = fc
  .record({
    lat: fc.integer({ min: 50_000_000, max: 51_800_000 }),
    lon: fc.integer({ min: 3_000_000, max: 6_000_000 }),
  })
  .map(({ lat, lon }) => ({ lat: lat / 1e6, lon: lon / 1e6 }))

describe('normalizeDegrees', () => {
  test.prop([fc.integer({ min: -100_000, max: 100_000 })])(
    'folds any angle into [0, 360)',
    (value) => {
      const result = normalizeDegrees(value)
      expect(result).toBeGreaterThanOrEqual(0)
      expect(result).toBeLessThan(360)
      expect((((value - result) % 360) + 360) % 360).toBe(0)
    },
  )

  it('keeps 0 and maps 360 and -90', () => {
    expect(normalizeDegrees(0)).toBe(0)
    expect(normalizeDegrees(360)).toBe(0)
    expect(normalizeDegrees(-90)).toBe(270)
  })
})

describe('destinationPoint and distanceMeters', () => {
  test.prop([point, fc.integer({ min: 0, max: 359 }), fc.integer({ min: 0, max: 60_000 })])(
    'travelling d metres lands d metres away',
    (from, bearing, meters) => {
      expect(distanceMeters(from, destinationPoint(from, bearing, meters))).toBeCloseTo(meters, 0)
    },
  )

  test.prop([point, point])('distance is symmetric and never negative', (a, b) => {
    const d = distanceMeters(a, b)
    expect(d).toBeGreaterThanOrEqual(0)
    expect(d).toBeCloseTo(distanceMeters(b, a), 6)
  })

  it('one degree of latitude is about 111 km', () => {
    expect(distanceMeters({ lat: 50, lon: 4 }, { lat: 51, lon: 4 })).toBeCloseTo(111_195, -2)
  })

  it('north raises the latitude, east the longitude', () => {
    const from = { lat: 50.9, lon: 4.48 }
    expect(destinationPoint(from, 0, 1000).lat).toBeGreaterThan(from.lat)
    expect(destinationPoint(from, 90, 1000).lon).toBeGreaterThan(from.lon)
  })
})
