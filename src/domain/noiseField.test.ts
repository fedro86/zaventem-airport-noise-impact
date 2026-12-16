/**
 * The noise field's rules: the weight rises with the level and falls with altitude, each
 * aircraft adds its position and a stretch of track, the field is densest at the aircraft.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import type { Aircraft } from '@/domain/aircraft'
import { distanceMeters } from '@/domain/geo'
import {
  GROUND_FACTOR,
  MAX_ALTITUDE_M,
  TRAIL_POINTS,
  densityGrid,
  fieldIntensity,
  kernelSigmaM,
  kernelWeight,
  mergeTrails,
  noiseColor,
  noiseSources,
  synthesizeTrail,
} from '@/domain/noiseField'

const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

const dbs = fc.integer({ min: 40, max: 110 })
const altitudes = fc.integer({ min: 0, max: 13_000 })

const plane = (overrides: Partial<Aircraft> = {}): Aircraft => ({
  id: 'abc123',
  callsign: 'TEST1',
  lat: 50.9,
  lon: 4.48,
  altitudeM: 600,
  onGround: false,
  speedMs: 80,
  headingDeg: 245,
  verticalRateMs: 5,
  category: 4,
  typeCode: 'A320',
  trail: [],
  ...overrides,
})

describe('kernelWeight', () => {
  test.prop([ordered(40, 110), altitudes])('rises with the level', ([low, high], altitude) => {
    expect(kernelWeight(high, altitude)).toBeGreaterThanOrEqual(kernelWeight(low, altitude))
  })

  test.prop([dbs, ordered(0, 13_000)])('falls with altitude', (db, [low, high]) => {
    expect(kernelWeight(db, high)).toBeLessThanOrEqual(kernelWeight(db, low))
  })

  test.prop([dbs, ordered(0, 13_000)])('strictly, once altitudes differ', (db, [low, high]) => {
    fc.pre(low < high)
    expect(kernelWeight(db, high)).toBeLessThan(kernelWeight(db, low))
  })

  test.prop([dbs, fc.integer({ min: -500, max: 13_000 })])('is always positive', (db, altitude) => {
    expect(kernelWeight(db, altitude)).toBeGreaterThan(0)
  })

  it('weighs 1 for the reference level at ground and halves at 600 m', () => {
    expect(kernelWeight(85, 0)).toBe(1)
    expect(kernelWeight(85, 600)).toBeCloseTo(0.5)
    expect(kernelWeight(95, 0)).toBeCloseTo(10)
  })

  it('treats a negative altitude as ground level', () => {
    expect(kernelWeight(85, -100)).toBe(kernelWeight(85, 0))
  })
})

describe('kernelSigmaM', () => {
  test.prop([ordered(0, 13_000)])('widens with altitude', ([low, high]) => {
    expect(kernelSigmaM(high)).toBeGreaterThanOrEqual(kernelSigmaM(low))
  })
})

describe('noiseSources', () => {
  test.prop([fc.integer({ min: 0, max: 359 }), fc.integer({ min: 20, max: 300 })])(
    'an airborne aircraft adds its position and a stretch of track behind it',
    (heading, speed) => {
      const aircraft = plane({ headingDeg: heading, speedMs: speed })
      const sources = noiseSources([aircraft])
      expect(sources).toHaveLength(1 + TRAIL_POINTS)
      expect(sources[0]).toMatchObject({ lat: aircraft.lat, lon: aircraft.lon })
      const distances = sources.map((s) => distanceMeters(aircraft, s))
      for (let i = 1; i < distances.length; i++)
        expect(distances[i]!).toBeGreaterThan(distances[i - 1]!)
    },
  )

  test.prop([fc.integer({ min: 0, max: 6000 })])(
    'the track fades behind the aircraft',
    (altitude) => {
      const sources = noiseSources([plane({ altitudeM: altitude, verticalRateMs: 0 })])
      for (let i = 1; i < sources.length; i++)
        expect(sources[i]!.weight).toBeLessThan(sources[i - 1]!.weight)
    },
  )

  test.prop([ordered(0, MAX_ALTITUDE_M)])('a higher aircraft weighs less', ([low, high]) => {
    const [lowSource] = noiseSources([plane({ altitudeM: low })])
    const [highSource] = noiseSources([plane({ altitudeM: high })])
    expect(highSource!.weight).toBeLessThanOrEqual(lowSource!.weight)
  })

  it('uses a recorded trail instead of synthesizing one', () => {
    const trail = [{ lat: 50.91, lon: 4.5, altitudeM: 500 }]
    const sources = noiseSources([plane({ trail })])
    expect(sources).toHaveLength(2)
    expect(sources[1]).toMatchObject({ lat: 50.91, lon: 4.5 })
  })

  it('counts ground traffic at a quarter and without a trail', () => {
    const sources = noiseSources([plane({ onGround: true, altitudeM: 50 })])
    expect(sources).toHaveLength(1)
    expect(sources[0]!.weight).toBeCloseTo(kernelWeight(85, 0) * GROUND_FACTOR)
  })

  it('leaves out cruising traffic and keeps aircraft without altitude', () => {
    expect(noiseSources([plane({ altitudeM: MAX_ALTITUDE_M + 1 })])).toEqual([])
    expect(noiseSources([plane({ altitudeM: null })]).length).toBeGreaterThan(0)
  })

  it('synthesizes nothing without a heading or speed', () => {
    expect(synthesizeTrail(plane({ headingDeg: null }))).toEqual([])
    expect(synthesizeTrail(plane({ speedMs: 0 }))).toEqual([])
  })
})

describe('densityGrid', () => {
  const bounds = { south: 50.7, west: 4.2, north: 51.1, east: 4.8 }

  test.prop([
    fc.integer({ min: 50_750, max: 51_050 }),
    fc.integer({ min: 4_250, max: 4_750 }),
    fc.integer({ min: 0, max: 3000 }),
  ])('is never negative and peaks in the cell of a lone aircraft', (lat, lon, altitude) => {
    const source = {
      lat: lat / 1000,
      lon: lon / 1000,
      weight: kernelWeight(85, altitude),
      sigmaM: kernelSigmaM(altitude),
    }
    const cols = 60
    const rows = 40
    const grid = densityGrid([source], bounds, cols, rows)
    expect(Math.min(...grid)).toBeGreaterThanOrEqual(0)
    const peak = grid.indexOf(Math.max(...grid))
    const col = Math.floor(((source.lon - bounds.west) / (bounds.east - bounds.west)) * cols)
    const row = Math.floor(((bounds.north - source.lat) / (bounds.north - bounds.south)) * rows)
    expect(Math.abs((peak % cols) - col)).toBeLessThanOrEqual(1)
    expect(Math.abs(Math.floor(peak / cols) - row)).toBeLessThanOrEqual(1)
  })

  it('is empty with no aircraft or no cells', () => {
    expect(Math.max(...densityGrid([], bounds, 10, 10))).toBe(0)
    expect(densityGrid([], bounds, 0, 0)).toHaveLength(0)
  })
})

describe('fieldIntensity and noiseColor', () => {
  test.prop([ordered(0, 1_000_000)])(
    'intensity grows with the field and stays within [0, 1]',
    ([a, b]) => {
      const low = fieldIntensity(a / 10_000)
      const high = fieldIntensity(b / 10_000)
      expect(high).toBeGreaterThanOrEqual(low)
      expect(high).toBeLessThanOrEqual(1)
      expect(low).toBeGreaterThanOrEqual(0)
    },
  )

  test.prop([ordered(0, 1000)])(
    'the colour grows more opaque and darker with intensity',
    ([a, b]) => {
      const low = noiseColor(a / 1000)
      const high = noiseColor(b / 1000)
      expect(high[3]).toBeGreaterThanOrEqual(low[3])
      for (const value of high) expect(value).toBeGreaterThanOrEqual(0)
      for (const value of high) expect(value).toBeLessThanOrEqual(255)
      if (low[3] > 0) expect(high[1]).toBeLessThanOrEqual(low[1])
    },
  )

  it('runs from transparent to dark red', () => {
    expect(noiseColor(0)).toEqual([0, 0, 0, 0])
    expect(noiseColor(1)).toEqual([120, 10, 18, 217])
    expect(fieldIntensity(-1)).toBe(0)
  })
})

describe('mergeTrails', () => {
  const position = fc.record({
    lat: fc.integer({ min: 50_700, max: 51_100 }).map((v) => v / 1000),
    lon: fc.integer({ min: 4_200, max: 4_800 }).map((v) => v / 1000),
  })

  test.prop([fc.array(position, { minLength: 1, maxLength: 12 })])(
    'records the track of an aircraft seen in every snapshot, most recent first, capped',
    (positions) => {
      let seen: Aircraft[] = []
      for (const p of positions) seen = mergeTrails(seen, [plane({ ...p, trail: [] })])
      const [last] = seen
      expect(last!.trail.length).toBeLessThanOrEqual(TRAIL_POINTS)
      const moves = positions.filter(
        (p, i) => i > 0 && (p.lat !== positions[i - 1]!.lat || p.lon !== positions[i - 1]!.lon),
      )
      expect(last!.trail.length).toBe(Math.min(TRAIL_POINTS, moves.length))
      if (last!.trail.length) {
        const previous = positions
          .slice(0, -1)
          .reverse()
          .find((p) => p.lat !== last!.lat || p.lon !== last!.lon)
        expect(last!.trail[0]).toMatchObject(previous!)
      }
    },
  )

  it('starts new and grounded aircraft without a trail', () => {
    const before = [plane({ id: 'a' }), plane({ id: 'b' })]
    const after = mergeTrails(before, [
      plane({ id: 'c', lat: 51 }),
      plane({ id: 'b', lat: 51, onGround: true }),
    ])
    expect(after.map((a) => a.trail)).toEqual([[], []])
  })
})
