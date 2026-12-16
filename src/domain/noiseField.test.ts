import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import type { Aircraft } from '@/domain/aircraft'
import { SAMPLE_AIRCRAFT } from '@/domain/aircraftSample'
import { STUDY_BOUNDS } from '@/domain/airport'
import {
  ALTITUDE_HALVING_M,
  DOUBLING_DB,
  REFERENCE_DB,
  densityGrid,
  kernelWeight,
  noiseSources,
  rampLevel,
} from '@/domain/noiseField'

const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

const db = fc.integer({ min: 40, max: 110 })
const altitude = fc.integer({ min: 0, max: 13_000 })

describe('kernelWeight', () => {
  test.prop([ordered(40, 110), altitude])('rises with the level', ([low, high], alt) => {
    expect(kernelWeight(high, alt)).toBeGreaterThanOrEqual(kernelWeight(low, alt))
  })

  test.prop([db, ordered(0, 13_000)])('falls with altitude', (level, [low, high]) => {
    expect(kernelWeight(level, high)).toBeLessThanOrEqual(kernelWeight(level, low))
  })

  test.prop([db, altitude])('is positive', (level, alt) => {
    expect(kernelWeight(level, alt)).toBeGreaterThan(0)
  })

  it('names its edges', () => {
    expect(kernelWeight(REFERENCE_DB, 0)).toBe(1)
    expect(kernelWeight(REFERENCE_DB + DOUBLING_DB, 0)).toBe(2)
    expect(kernelWeight(REFERENCE_DB, ALTITUDE_HALVING_M)).toBe(0.5)
    expect(kernelWeight(REFERENCE_DB, -50)).toBe(1)
  })
})

const plane = (over: Partial<Aircraft>): Aircraft => ({
  icao24: 'abc',
  callsign: null,
  lat: 50.9,
  lon: 4.48,
  altitudeM: 300,
  onGround: false,
  velocityMps: 80,
  headingDeg: 244,
  verticalRateMps: 10,
  category: 4,
  typeCode: null,
  ...over,
})

describe('noiseSources', () => {
  test.prop([fc.integer({ min: 0, max: 13_000 })])(
    'the aircraft itself weighs the most of its stretch',
    (alt) => {
      const sources = noiseSources([plane({ altitudeM: alt, verticalRateMps: 0 })])
      for (const s of sources.slice(1)) expect(s.weight).toBeLessThan(sources[0]!.weight)
    },
  )

  it('skips aircraft whose altitude is unknown', () => {
    expect(noiseSources([plane({ altitudeM: null })])).toEqual([])
  })

  it('a louder type weighs more at the same place', () => {
    const [quiet] = noiseSources([plane({ typeCode: 'C172', velocityMps: 0 })])
    const [loud] = noiseSources([plane({ typeCode: 'B744', velocityMps: 0 })])
    expect(loud!.weight).toBeGreaterThan(quiet!.weight)
  })
})

const inside = fc.record({
  lat: fc.integer({ min: 66_000, max: 114_000 }).map((v) => 50 + v / 100_000),
  lon: fc.integer({ min: 6_000, max: 94_000 }).map((v) => 4 + v / 100_000),
  weight: fc.integer({ min: 1, max: 1000 }).map((v) => v / 100),
})

describe('densityGrid', () => {
  test.prop([fc.array(inside, { maxLength: 8 })])('is never negative', (sources) => {
    const grid = densityGrid(sources, STUDY_BOUNDS, 30, 20)
    for (const v of grid.values) expect(v).toBeGreaterThanOrEqual(0)
    expect(grid.max).toBe(Math.max(0, ...grid.values))
  })

  test.prop([inside])('peaks at the cell of a lone source', (source) => {
    const cols = 45
    const rows = 50
    const grid = densityGrid([source], STUDY_BOUNDS, cols, rows)
    const peak = grid.values.indexOf(grid.max)
    const row = Math.floor(
      (STUDY_BOUNDS.north - source.lat) / ((STUDY_BOUNDS.north - STUDY_BOUNDS.south) / rows),
    )
    const col = Math.floor(
      (source.lon - STUDY_BOUNDS.west) / ((STUDY_BOUNDS.east - STUDY_BOUNDS.west) / cols),
    )
    expect(Math.abs(Math.floor(peak / cols) - row)).toBeLessThanOrEqual(1)
    expect(Math.abs((peak % cols) - col)).toBeLessThanOrEqual(1)
  })

  test.prop([inside, fc.integer({ min: 2, max: 10 })])(
    'scales with the weight',
    (source, factor) => {
      const one = densityGrid([source], STUDY_BOUNDS, 20, 20)
      const more = densityGrid(
        [{ ...source, weight: source.weight * factor }],
        STUDY_BOUNDS,
        20,
        20,
      )
      expect(more.max).toBeCloseTo(one.max * factor, 6)
    },
  )

  it('is empty without sources', () => {
    expect(densityGrid([], STUDY_BOUNDS, 10, 10).max).toBe(0)
  })

  it('on the sample, the strongest cells are a small core, not a saturated blob', () => {
    const grid = densityGrid(noiseSources(SAMPLE_AIRCRAFT), STUDY_BOUNDS, 120, 90)
    const levels = [...grid.values].map((v) => rampLevel(v, grid.max))
    const top = levels.filter((l) => l > 0.9).length
    const any = levels.filter((l) => l > 0.05).length
    expect(top).toBeGreaterThan(0)
    expect(top / any).toBeLessThan(0.15)
  })
})

describe('rampLevel', () => {
  test.prop([ordered(0, 10_000), fc.integer({ min: 1, max: 10_000 })])(
    'stays in [0, 1] and grows with the value',
    ([low, high], max) => {
      const a = rampLevel(low, max)
      const b = rampLevel(high, max)
      expect(a).toBeGreaterThanOrEqual(0)
      expect(b).toBeLessThanOrEqual(1)
      expect(b).toBeGreaterThanOrEqual(a)
    },
  )

  it('names its edges', () => {
    expect(rampLevel(0, 5)).toBe(0)
    expect(rampLevel(5, 5)).toBe(1)
    expect(rampLevel(3, 0)).toBe(0)
  })
})
