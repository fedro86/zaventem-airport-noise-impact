import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import {
  CATEGORY_LEVELS,
  HALF_WEIGHT_ALTITUDE_M,
  REFERENCE_DB,
  TYPE_LEVELS,
  UNKNOWN_DB,
  kernelWeight,
  noiseLevel,
} from '@/domain/noise'

const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))
const db = fc.integer({ min: 40, max: 110 })
const altitude = fc.integer({ min: -300, max: 13000 })

describe('noise table', () => {
  it('lists each category and type once, with a plausible placeholder level', () => {
    const categories = CATEGORY_LEVELS.map((c) => c.category)
    const types = TYPE_LEVELS.map((t) => t.typeCode)
    expect(new Set(categories).size).toBe(categories.length)
    expect(new Set(types).size).toBe(types.length)
    for (const { db } of [...CATEGORY_LEVELS, ...TYPE_LEVELS]) {
      expect(db).toBeGreaterThanOrEqual(40)
      expect(db).toBeLessThanOrEqual(110)
    }
  })

  it('orders the weight classes: light < small < large < heavy', () => {
    const level = (category: number) => noiseLevel({ category }).db
    expect(level(2)).toBeLessThan(level(3))
    expect(level(3)).toBeLessThan(level(4))
    expect(level(4)).toBeLessThan(level(6))
  })

  test.prop([fc.option(fc.string({ maxLength: 6 })), fc.option(fc.integer({ min: -5, max: 30 }))])(
    'always gives a level, from the table or the unknown one',
    (typeCode, category) => {
      const { db, source } = noiseLevel({ typeCode, category })
      const listed = [...CATEGORY_LEVELS, ...TYPE_LEVELS].map((l) => l.db)
      expect(source === 'unknown' ? db === UNKNOWN_DB : listed.includes(db)).toBe(true)
    },
  )

  test.prop([fc.constantFrom(...TYPE_LEVELS), fc.integer({ min: 0, max: 20 })])(
    'prefers the type code over the category',
    (type, category) => {
      expect(noiseLevel({ typeCode: type.typeCode.toLowerCase(), category })).toEqual({
        db: type.db,
        source: 'type',
      })
    },
  )

  it('falls back to the category, then to the unknown level', () => {
    expect(noiseLevel({ typeCode: 'ZZZZ', category: 6 })).toEqual({ db: 90, source: 'category' })
    expect(noiseLevel({ category: 1 })).toEqual({ db: UNKNOWN_DB, source: 'unknown' })
    expect(noiseLevel({})).toEqual({ db: UNKNOWN_DB, source: 'unknown' })
  })
})

describe('kernelWeight', () => {
  test.prop([db, altitude])('is positive and finite', (level, alt) => {
    const weight = kernelWeight(level, alt)
    expect(weight).toBeGreaterThan(0)
    expect(Number.isFinite(weight)).toBe(true)
  })

  test.prop([ordered(40, 110), altitude])('rises with the level', ([low, high], alt) => {
    expect(kernelWeight(high, alt)).toBeGreaterThanOrEqual(kernelWeight(low, alt))
  })

  test.prop([db, ordered(-300, 13000)])('falls with altitude', (level, [low, high]) => {
    expect(kernelWeight(level, high)).toBeLessThanOrEqual(kernelWeight(level, low))
  })

  it('names its edges', () => {
    expect(kernelWeight(REFERENCE_DB, 0)).toBe(1)
    expect(kernelWeight(REFERENCE_DB, null)).toBe(1)
    expect(kernelWeight(REFERENCE_DB, -50)).toBe(1)
    expect(kernelWeight(REFERENCE_DB, HALF_WEIGHT_ALTITUDE_M)).toBeCloseTo(0.5)
    expect(kernelWeight(REFERENCE_DB + 6, 0)).toBeCloseTo(2, 1)
  })
})
