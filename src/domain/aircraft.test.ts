import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { TRAIL_S, TRAIL_STEP_S, trackStretch, type Aircraft } from '@/domain/aircraft'

const base: Aircraft = {
  icao24: 'abc123',
  callsign: 'TEST1',
  lat: 50.9,
  lon: 4.48,
  altitudeM: 1000,
  onGround: false,
  velocityMps: 100,
  headingDeg: 90,
  verticalRateMps: 0,
  category: 4,
  typeCode: null,
}

const flying = fc.record({
  lat: fc.integer({ min: 50_500, max: 51_300 }).map((v) => v / 1000),
  lon: fc.integer({ min: 3_800, max: 5_200 }).map((v) => v / 1000),
  altitudeM: fc.integer({ min: 0, max: 13_000 }),
  velocityMps: fc.integer({ min: 1, max: 300 }),
  headingDeg: fc.integer({ min: 0, max: 359 }),
  verticalRateMps: fc.integer({ min: -30, max: 30 }),
})

describe('trackStretch', () => {
  test.prop([flying])('starts at the aircraft and goes back TRAIL_S seconds', (plane) => {
    const points = trackStretch({ ...base, ...plane })!
    expect(points).toHaveLength(1 + TRAIL_S / TRAIL_STEP_S)
    expect(points[0]).toMatchObject({ lat: plane.lat, lon: plane.lon, ageS: 0 })
    expect(points.at(-1)!.ageS).toBe(TRAIL_S)
  })

  test.prop([flying])('moves further away with age, never below the ground', (plane) => {
    const points = trackStretch({ ...base, ...plane })!
    const distance = (p: { lat: number; lon: number }) =>
      Math.hypot(p.lat - plane.lat, (p.lon - plane.lon) * Math.cos((plane.lat * Math.PI) / 180))
    for (let i = 1; i < points.length; i++) {
      expect(distance(points[i]!)).toBeGreaterThan(distance(points[i - 1]!))
      expect(points[i]!.altitudeM).toBeGreaterThanOrEqual(0)
    }
  })

  test.prop([flying])('a climbing aircraft was lower before', (plane) => {
    const points = trackStretch({ ...base, ...plane, verticalRateMps: 10, altitudeM: 5000 })!
    for (let i = 1; i < points.length; i++)
      expect(points[i]!.altitudeM).toBeLessThan(points[i - 1]!.altitudeM)
  })

  it('heading east, the trail lies to the west', () => {
    const points = trackStretch(base)!
    expect(points[1]!.lon).toBeLessThan(base.lon)
    expect(points[1]!.lat).toBeCloseTo(base.lat, 6)
  })

  it('a stationary aircraft or one without heading is one point', () => {
    expect(trackStretch({ ...base, velocityMps: 0 })).toHaveLength(1)
    expect(trackStretch({ ...base, headingDeg: null })).toHaveLength(1)
  })

  it('unknown altitude in flight cannot be placed; on the ground it is zero', () => {
    expect(trackStretch({ ...base, altitudeM: null })).toBeNull()
    expect(trackStretch({ ...base, altitudeM: null, onGround: true })![0]!.altitudeM).toBe(0)
  })
})
