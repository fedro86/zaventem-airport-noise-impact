import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { AIRPORT, STUDY_WINDOW } from '@/domain/airport'
import type { Aircraft } from '@/domain/aircraft'
import {
  CATEGORY_LEVELS,
  FIELD_COLS,
  FIELD_FLOOR,
  FIELD_ROWS,
  FIELD_TOP,
  TRAIL_STEPS,
  TYPE_LEVELS,
  UNKNOWN_DB,
  fieldLevel,
  kernelWeight,
  noiseField,
  noiseLevel,
  noiseSources,
  offset,
  trafficField,
} from '@/domain/noise'
import { SAMPLE_TRAFFIC } from '@/domain/sampleTraffic'

/** Two ordered values in a real range: [low, high]. */
const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

const decibels = fc.integer({ min: 50, max: 110 })
const altitude = fc.integer({ min: 0, max: 45_000 })

const flying = (over: Partial<Aircraft> = {}): Aircraft => ({
  icao24: 'abc123',
  callsign: 'TEST1',
  typeCode: 'A320',
  category: 4,
  position: AIRPORT.position,
  altitudeFt: 1000,
  onGround: false,
  speedKt: 160,
  trackDeg: 245,
  verticalRateFpm: 0,
  ...over,
})

describe('the placeholder level table', () => {
  it('reads the type code first, then the emitter category, then falls back', () => {
    expect(noiseLevel({ typeCode: 'B744', category: 2 })).toMatchObject({ db: 95, basis: 'type' })
    expect(noiseLevel({ typeCode: 'b744', category: null })).toMatchObject({ basis: 'type' })
    expect(noiseLevel({ typeCode: 'ZZZZ', category: 6 })).toMatchObject({
      db: 92,
      basis: 'category',
    })
    expect(noiseLevel({ typeCode: null, category: 0 })).toMatchObject({
      db: UNKNOWN_DB,
      basis: 'unknown',
    })
  })

  test.prop([fc.constantFrom(...Object.keys(TYPE_LEVELS)), fc.integer({ min: 0, max: 20 })])(
    'a known type code always wins over the category',
    (typeCode, category) => {
      expect(noiseLevel({ typeCode, category }).db).toBe(TYPE_LEVELS[typeCode]!.db)
    },
  )

  it('holds plausible placeholder levels, heavier aircraft louder', () => {
    for (const level of [...Object.values(TYPE_LEVELS), ...Object.values(CATEGORY_LEVELS)]) {
      expect(level.db).toBeGreaterThanOrEqual(50)
      expect(level.db).toBeLessThanOrEqual(110)
    }
    expect(CATEGORY_LEVELS[6]!.db).toBeGreaterThan(CATEGORY_LEVELS[4]!.db)
    expect(CATEGORY_LEVELS[4]!.db).toBeGreaterThan(CATEGORY_LEVELS[2]!.db)
  })
})

describe('kernelWeight', () => {
  test.prop([ordered(50, 110), altitude])('rises with the level', ([low, high], ft) => {
    fc.pre(low < high)
    expect(kernelWeight(high, ft)).toBeGreaterThan(kernelWeight(low, ft))
  })

  test.prop([decibels, ordered(0, 45_000)])('falls with altitude', (db, [low, high]) => {
    fc.pre(low < high)
    expect(kernelWeight(db, high)).toBeLessThan(kernelWeight(db, low))
  })

  test.prop([decibels, altitude])('is positive and at most its ground value', (db, ft) => {
    expect(kernelWeight(db, ft)).toBeGreaterThan(0)
    expect(kernelWeight(db, ft)).toBeLessThanOrEqual(kernelWeight(db, 0))
  })

  it('treats a negative altitude as the ground', () => {
    expect(kernelWeight(85, -300)).toBe(kernelWeight(85, 0))
  })
})

describe('noiseSources', () => {
  it('puts the position first, then a stretch of track behind it', () => {
    const sources = noiseSources(flying({ trackDeg: 90 }))
    expect(sources).toHaveLength(TRAIL_STEPS + 1)
    expect(sources[0]!.position).toEqual(AIRPORT.position)
    // Flying east: the trail lies to the west, further at each step.
    const lons = sources.map((s) => s.position[1])
    for (let i = 1; i < lons.length; i++) expect(lons[i]!).toBeLessThan(lons[i - 1]!)
  })

  test.prop([fc.integer({ min: 0, max: 30_000 }), fc.integer({ min: 0, max: 359 })])(
    'level flight: each older point weighs less',
    (ft, track) => {
      const weights = noiseSources(flying({ altitudeFt: ft, trackDeg: track })).map((s) => s.weight)
      for (let i = 1; i < weights.length; i++) expect(weights[i]!).toBeLessThan(weights[i - 1]!)
    },
  )

  it('weighs a whole aircraft as its kernel weight when level', () => {
    const total = noiseSources(flying()).reduce((sum, s) => sum + s.weight, 0)
    expect(total).toBeCloseTo(kernelWeight(85, 1000))
  })

  it('leaves out aircraft on the ground or without altitude, keeps a hovering one', () => {
    expect(noiseSources(flying({ onGround: true }))).toEqual([])
    expect(noiseSources(flying({ altitudeFt: null }))).toEqual([])
    expect(noiseSources(flying({ speedKt: null }))).toHaveLength(1)
  })
})

describe('noiseField', () => {
  const window = STUDY_WINDOW
  const somewhere = fc.tuple(
    fc
      .integer({ min: 0, max: 1000 })
      .map((i) => window.south + ((window.north - window.south) * i) / 1000),
    fc
      .integer({ min: 0, max: 1000 })
      .map((i) => window.west + ((window.east - window.west) * i) / 1000),
  )

  test.prop([somewhere, fc.integer({ min: 1, max: 100 })])(
    'peaks in the cell of its source',
    ([lat, lon], weight) => {
      const field = noiseField([{ position: [lat, lon], weight }], window, 40, 30)
      const peak = field.values.indexOf(Math.max(...field.values))
      const row = Math.min(
        29,
        Math.floor(((window.north - lat) / (window.north - window.south)) * 30),
      )
      const col = Math.min(39, Math.floor(((lon - window.west) / (window.east - window.west)) * 40))
      expect(Math.abs(Math.floor(peak / 40) - row)).toBeLessThanOrEqual(1)
      expect(Math.abs((peak % 40) - col)).toBeLessThanOrEqual(1)
    },
  )

  test.prop([somewhere, somewhere, fc.integer({ min: 1, max: 100 })])(
    'adding a source never lowers a cell',
    (a, b, weight) => {
      const one = noiseField([{ position: a, weight }], window, 30, 20)
      const two = noiseField(
        [
          { position: a, weight },
          { position: b, weight },
        ],
        window,
        30,
        20,
      )
      one.values.forEach((v, i) => expect(two.values[i]!).toBeGreaterThanOrEqual(v))
    },
  )

  it('is empty without traffic', () => {
    expect(trafficField([], window, 10, 10).values.every((v) => v === 0)).toBe(true)
  })

  it('moves a point along a bearing', () => {
    const north = offset(AIRPORT.position, 0, 10)
    expect(north[0]).toBeGreaterThan(AIRPORT.position[0])
    expect(north[1]).toBeCloseTo(AIRPORT.position[1])
  })
})

describe('fieldLevel', () => {
  test.prop([ordered(0, 10_000)])('never decreases, stays in [0, 1]', ([low, high]) => {
    const a = fieldLevel(low / 1000)
    const b = fieldLevel(high / 1000)
    expect(b).toBeGreaterThanOrEqual(a)
    expect(a).toBeGreaterThanOrEqual(0)
    expect(b).toBeLessThanOrEqual(1)
  })

  it('names its edges', () => {
    expect(fieldLevel(FIELD_FLOOR)).toBe(0)
    expect(fieldLevel(FIELD_TOP)).toBe(1)
    expect(fieldLevel(Number.NaN)).toBe(0)
  })

  it('the bundled sample reaches the top color in a small core and spreads over the ramp', () => {
    const field = trafficField(SAMPLE_TRAFFIC, STUDY_WINDOW, FIELD_COLS, FIELD_ROWS)
    const levels = [...field.values].map(fieldLevel).filter((l) => l > 0)
    const top = levels.filter((l) => l >= 1).length
    expect(top).toBeGreaterThan(0)
    expect(top / levels.length).toBeLessThan(0.05)
    expect(levels.filter((l) => l < 0.5).length / levels.length).toBeGreaterThan(0.4)
  })
})
