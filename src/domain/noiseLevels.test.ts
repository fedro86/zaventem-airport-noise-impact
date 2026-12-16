/**
 * placeholderLevel: the type code wins, then the emitter category, then the default; what is
 * not an aircraft makes no noise. Checked over every category and type in the table.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import {
  CATEGORY_LEVELS,
  TYPE_LEVELS,
  UNKNOWN_AIRCRAFT_DB,
  placeholderLevel,
} from '@/domain/noiseLevels'

const types = TYPE_LEVELS.map((row) => row.key)

describe('placeholderLevel', () => {
  test.prop([fc.constantFrom(...types), fc.option(fc.integer({ min: 0, max: 20 }))])(
    'a known type code wins over any category',
    (typeCode, category) => {
      const row = TYPE_LEVELS.find((r) => r.key === typeCode)!
      expect(placeholderLevel({ typeCode, category })).toEqual({ db: row.db, source: 'type' })
    },
  )

  test.prop([fc.integer({ min: 0, max: 20 })])(
    'every category gives a plausible level or none',
    (category) => {
      const level = placeholderLevel({ typeCode: null, category })
      if (level) {
        expect(level.db).toBeGreaterThanOrEqual(40)
        expect(level.db).toBeLessThanOrEqual(110)
      } else {
        expect([11, 13, 15, 16, 17, 18, 19, 20]).toContain(category)
      }
    },
  )

  test.prop([fc.string({ maxLength: 6 }).filter((s) => !types.includes(s.trim().toUpperCase()))])(
    'an unknown type falls back to the category, then the default',
    (typeCode) => {
      expect(placeholderLevel({ typeCode, category: 6 })).toEqual({ db: 92, source: 'category' })
      expect(placeholderLevel({ typeCode, category: null })).toEqual({
        db: UNKNOWN_AIRCRAFT_DB,
        source: 'default',
      })
    },
  )

  it('reads type codes whatever their case and padding', () => {
    expect(placeholderLevel({ typeCode: ' b744 ', category: null })?.db).toBe(96)
  })

  it('ranks the table: heavy louder than large, large louder than light', () => {
    const db = (key: string) => CATEGORY_LEVELS.find((r) => r.key === key)!.db
    expect(db('6')).toBeGreaterThan(db('4'))
    expect(db('4')).toBeGreaterThan(db('2'))
  })

  it('gives no level to ground vehicles and obstacles', () => {
    expect(placeholderLevel({ typeCode: null, category: 17 })).toBeNull()
    expect(placeholderLevel({ typeCode: null, category: 19 })).toBeNull()
  })

  it('treats "no information" categories as an unknown aircraft', () => {
    expect(placeholderLevel({ typeCode: null, category: 0 })?.source).toBe('default')
    expect(placeholderLevel({ typeCode: null, category: 1 })?.source).toBe('default')
  })
})
