import { describe, expect, it } from 'vitest'
import type { Aircraft } from '@/domain/aircraft'
import { distanceM } from '@/domain/geo'
import {
  CATEGORY_LEVELS,
  DEFAULT_LEVEL_DB,
  kernelSigmaM,
  kernelWeight,
  noiseLevel,
  noiseSources,
  TRACK_DECAY,
  TRACK_STEP_S,
  TRACK_STEPS,
  TYPE_LEVELS,
  trackStretch,
} from '@/domain/noise'

const aircraft = (over: Partial<Aircraft> = {}): Aircraft => ({
  icao24: 'abc123',
  callsign: 'TEST1',
  originCountry: 'Belgium',
  lat: 50.9,
  lon: 4.4,
  altitudeM: 500,
  onGround: false,
  velocityMs: 80,
  trackDeg: 245,
  verticalRateMs: 5,
  category: null,
  typeCode: null,
  positionTime: 0,
  ...over,
})

describe('noise table', () => {
  it('covers every ADS-B emitter category 0–20', () => {
    expect(Object.keys(CATEGORY_LEVELS).map(Number)).toEqual([...Array(21).keys()])
  })

  it('ranks heavier categories louder', () => {
    const db = (n: number) => CATEGORY_LEVELS[n]!.db!
    expect(db(2)).toBeLessThan(db(3))
    expect(db(3)).toBeLessThan(db(4))
    expect(db(4)).toBeLessThan(db(6))
  })

  it('has plausible placeholder levels for every type code', () => {
    for (const [code, entry] of Object.entries(TYPE_LEVELS)) {
      expect(code).toMatch(/^[A-Z0-9]{4}$/)
      expect(entry.db).toBeGreaterThanOrEqual(50)
      expect(entry.db).toBeLessThanOrEqual(100)
      expect(entry.name).not.toBe('')
    }
  })

  it('uses the type first, then the category, then the default', () => {
    expect(noiseLevel({ typeCode: ' b77w ', category: 2 })).toEqual({
      db: 91,
      source: 'type',
      basis: 'B77W',
    })
    expect(noiseLevel({ typeCode: 'ZZZZ', category: 6 })).toMatchObject({
      db: 90,
      source: 'category',
    })
    expect(noiseLevel({ typeCode: null, category: 0 })).toMatchObject({
      db: DEFAULT_LEVEL_DB,
      source: 'default',
    })
    expect(noiseLevel({ typeCode: null, category: null })).toMatchObject({ source: 'default' })
    expect(noiseLevel({ typeCode: null, category: 99 })).toMatchObject({ source: 'default' })
  })

  it('leaves ground vehicles and obstacles out', () => {
    for (const n of [16, 17, 18, 19, 20, 11]) {
      expect(noiseLevel({ typeCode: null, category: n })).toBeNull()
    }
  })
})

describe('kernel weights', () => {
  it('weighs 1 for the reference level on the ground... in the air at 0 m', () => {
    expect(kernelWeight(80, 0)).toBeCloseTo(1)
  })

  it('doubles every 6 dB (sound pressure)', () => {
    expect(kernelWeight(86, 0) / kernelWeight(80, 0)).toBeCloseTo(1.995, 2)
  })

  it('rises with the level and falls with altitude', () => {
    expect(kernelWeight(90, 500)).toBeGreaterThan(kernelWeight(80, 500))
    expect(kernelWeight(85, 300)).toBeGreaterThan(kernelWeight(85, 1000))
    expect(kernelWeight(85, 1000)).toBeCloseTo(kernelWeight(85, 0) / 2)
    expect(kernelWeight(85, 10_000)).toBeLessThan(0.02)
  })

  it('treats unknown or negative altitude as the ground, and taxiing as quieter', () => {
    expect(kernelWeight(84, null)).toBe(kernelWeight(84, 0))
    expect(kernelWeight(84, -30)).toBe(kernelWeight(84, 0))
    expect(kernelWeight(84, 0, true)).toBeCloseTo(kernelWeight(84, 0) * 0.3)
  })

  it('spreads wider with altitude, up to a cap', () => {
    expect(kernelSigmaM(0)).toBe(700)
    expect(kernelSigmaM(1000)).toBe(1300)
    expect(kernelSigmaM(20_000)).toBe(4000)
    expect(kernelSigmaM(1000, true)).toBe(500)
  })
})

describe('track stretch and sources', () => {
  it('projects live positions back along the track', () => {
    const points = trackStretch(aircraft())
    expect(points).toHaveLength(TRACK_STEPS + 1)
    expect(distanceM(points[0]!, points[1]!)).toBeCloseTo(80 * TRACK_STEP_S, -1)
    // Flying 245°, earlier points are to the north-east, and lower (climbing at 5 m/s).
    expect(points[1]!.lon).toBeGreaterThan(points[0]!.lon)
    expect(points[1]!.altitudeM).toBe(500 - 5 * TRACK_STEP_S)
  })

  it('uses the recorded track when there is one (sample), newest first', () => {
    const points = trackStretch(
      aircraft({
        track: [
          { lat: 1, lon: 1 },
          { lat: 2, lon: 2, altitudeM: 100 },
        ],
      }),
    )
    expect(points.map((p) => p.lat)).toEqual([50.9, 2, 1])
    expect(points[1]!.altitudeM).toBe(100)
    expect(points[2]!.altitudeM).toBe(500)
  })

  it('has no stretch for aircraft without speed or heading, or on the ground', () => {
    expect(trackStretch(aircraft({ velocityMs: null }))).toHaveLength(1)
    expect(trackStretch(aircraft({ trackDeg: null }))).toHaveLength(1)
    expect(trackStretch(aircraft({ onGround: true }))).toHaveLength(1)
  })

  it('turns aircraft into decaying kernels and skips silent ones', () => {
    const sources = noiseSources([
      aircraft({ typeCode: 'A320', verticalRateMs: 0 }),
      aircraft({ category: 17 }),
    ])
    expect(sources).toHaveLength(TRACK_STEPS + 1)
    expect(sources[1]!.weight / sources[0]!.weight).toBeCloseTo(TRACK_DECAY)
    expect(sources[0]!.weight).toBeCloseTo(kernelWeight(84, 500))
  })

  it('drops negligible kernels (high cruise)', () => {
    expect(noiseSources([aircraft({ altitudeM: 40_000, category: 2 })])).toEqual([])
  })
})
