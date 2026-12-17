/** The kernel weights and the density field, as properties over real ranges. */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import {
  FULL_SCALE,
  REFERENCE_DB,
  TRACK_POINTS,
  densityGrid,
  kernelPoints,
  kernelSigmaM,
  kernelWeight,
  offsetPosition,
  rampLevel,
} from '@/domain/noiseField'

const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

const db = fc.integer({ min: 55, max: 100 })
const altitude = fc.integer({ min: 0, max: 12_000 })
const BOX = { south: 50.8, west: 4.3, north: 51.0, east: 4.6 }

describe('kernelWeight', () => {
  test.prop([ordered(55, 100), altitude])('rises with the decibel level', ([low, high], alt) => {
    expect(kernelWeight(high, alt)).toBeGreaterThanOrEqual(kernelWeight(low, alt))
  })

  test.prop([db, ordered(0, 12_000)])('falls with altitude', (level, [low, high]) => {
    expect(kernelWeight(level, high)).toBeLessThanOrEqual(kernelWeight(level, low))
  })

  test.prop([db, altitude])('is positive and finite', (level, alt) => {
    const weight = kernelWeight(level, alt)
    expect(weight).toBeGreaterThan(0)
    expect(Number.isFinite(weight)).toBe(true)
  })

  test.prop([db, fc.integer({ min: -500, max: 0 })])(
    'treats altitude below 0 as the ground',
    (level, alt) => {
      expect(kernelWeight(level, alt)).toBe(kernelWeight(level, 0))
    },
  )

  it('weighs 1 at the reference level on the ground, and 20 dB more is 10 times', () => {
    expect(kernelWeight(REFERENCE_DB, 0)).toBe(1)
    expect(kernelWeight(REFERENCE_DB + 20, 0)).toBeCloseTo(10)
  })

  test.prop([ordered(0, 12_000)])('the kernel widens with altitude', ([low, high]) => {
    expect(kernelSigmaM(high)).toBeGreaterThanOrEqual(kernelSigmaM(low))
  })
})

describe('kernelPoints', () => {
  const aircraft = fc.record({
    lat: fc.integer({ min: 50_800, max: 51_000 }).map((v) => v / 1000),
    lon: fc.integer({ min: 4_300, max: 4_600 }).map((v) => v / 1000),
    altitudeM: altitude,
    db,
    headingDeg: fc.option(fc.integer({ min: 0, max: 359 }), { nil: null }),
    speedMps: fc.option(fc.integer({ min: 0, max: 300 }), { nil: null }),
  })

  test.prop([aircraft])('starts at the aircraft and fades along the track behind it', (a) => {
    const points = kernelPoints(a)
    expect(points[0]).toMatchObject({
      lat: a.lat,
      lon: a.lon,
      weight: kernelWeight(a.db, a.altitudeM),
    })
    const moving = a.headingDeg !== null && a.speedMps !== null && a.speedMps > 0
    expect(points).toHaveLength(moving ? TRACK_POINTS + 1 : 1)
    for (let i = 1; i < points.length; i++)
      expect(points[i]!.weight).toBeLessThan(points[i - 1]!.weight)
  })

  it('puts the track behind a westbound aircraft to its east', () => {
    const points = kernelPoints({
      lat: 50.9,
      lon: 4.48,
      altitudeM: 300,
      db: 85,
      headingDeg: 270,
      speedMps: 80,
    })
    expect(points.at(-1)!.lon).toBeGreaterThan(4.48)
    expect(points.at(-1)!.lat).toBeCloseTo(50.9, 6)
  })
})

describe('offsetPosition', () => {
  test.prop([fc.integer({ min: 0, max: 359 }), fc.integer({ min: 0, max: 20_000 })])(
    'moves about the asked distance',
    (bearing, distance) => {
      const to = offsetPosition(50.9, 4.48, bearing, distance)
      const dy = (to.lat - 50.9) * 111_320
      const dx = (to.lon - 4.48) * 111_320 * Math.cos((50.9 * Math.PI) / 180)
      expect(Math.hypot(dx, dy)).toBeCloseTo(distance, 3)
    },
  )
})

describe('densityGrid and rampLevel', () => {
  test.prop([ordered(55, 100)])(
    'a louder aircraft makes a denser field at its position',
    ([low, high]) => {
      const at = (level: number) => {
        const grid = densityGrid(
          kernelPoints({
            lat: 50.9,
            lon: 4.45,
            altitudeM: 0,
            db: level,
            headingDeg: null,
            speedMps: null,
          }),
          BOX,
          30,
          20,
        )
        return Math.max(...grid.values)
      }
      expect(at(high)).toBeGreaterThanOrEqual(at(low))
    },
  )

  it('is empty without aircraft, and peaks at the aircraft', () => {
    expect(Math.max(...densityGrid([], BOX, 10, 10).values)).toBe(0)
    const grid = densityGrid([{ lat: 50.945, lon: 4.3825, weight: 1, sigmaM: 700 }], BOX, 20, 20)
    const peak = grid.values.indexOf(Math.max(...grid.values))
    expect([Math.floor(peak / 20), peak % 20]).toEqual([5, 5])
  })

  it('ignores a point outside the window', () => {
    const grid = densityGrid([{ lat: 52, lon: 6, weight: 1, sigmaM: 700 }], BOX, 10, 10)
    expect(Math.max(...grid.values)).toBe(0)
  })

  test.prop([ordered(0, 1000)])(
    'the ramp grows with density and stays within 0..1',
    ([low, high]) => {
      expect(rampLevel(high / 10)).toBeGreaterThanOrEqual(rampLevel(low / 10))
      expect(rampLevel(high / 10)).toBeLessThanOrEqual(1)
      expect(rampLevel(low / 10)).toBeGreaterThanOrEqual(0)
    },
  )

  it('reaches the top of the ramp at the full scale', () => {
    expect(rampLevel(0)).toBe(0)
    expect(rampLevel(FULL_SCALE)).toBe(1)
    expect(rampLevel(FULL_SCALE * 10)).toBe(1)
  })
})
