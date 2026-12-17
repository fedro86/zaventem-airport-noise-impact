/** The placeholder noise table: lookups over every code, then the named rows. */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { CATEGORY_LEVELS, TYPE_LEVELS, UNKNOWN_DB, noiseLevelDb } from '@/domain/noiseLevel'

const all = [...CATEGORY_LEVELS, ...TYPE_LEVELS].map((row) => row.db)
const types = fc.constantFrom(...TYPE_LEVELS)
const category = fc.integer({ min: -1, max: 25 })

describe('noiseLevelDb', () => {
  test.prop([fc.option(fc.string(), { nil: null }), fc.option(category, { nil: null })])(
    'always gives a level within the table, or the unknown level',
    (typeCode, cat) => {
      const { db } = noiseLevelDb({ typeCode, category: cat })
      expect([...all, UNKNOWN_DB]).toContain(db)
    },
  )

  test.prop([types, fc.option(category, { nil: null })])(
    'a known type code wins over the category',
    (row, cat) => {
      expect(noiseLevelDb({ typeCode: row.code, category: cat })).toEqual({
        db: row.db,
        source: 'type',
      })
    },
  )

  test.prop([types])('matches type codes regardless of case and spaces', (row) => {
    expect(noiseLevelDb({ typeCode: ` ${row.code.toLowerCase()} ` }).db).toBe(row.db)
  })

  test.prop([category])('without a type, the category decides', (cat) => {
    const row = CATEGORY_LEVELS.find((r) => r.code === String(cat))
    expect(noiseLevelDb({ category: cat })).toEqual(
      row ? { db: row.db, source: 'category' } : { db: UNKNOWN_DB, source: 'unknown' },
    )
  })

  it('names the rows', () => {
    expect(noiseLevelDb({ typeCode: 'B744' }).db).toBeGreaterThan(
      noiseLevelDb({ typeCode: 'AT76' }).db,
    )
    expect(noiseLevelDb({ category: 6 }).db).toBeGreaterThan(noiseLevelDb({ category: 2 }).db)
    expect(noiseLevelDb({ typeCode: 'ZZZZ', category: 0 })).toEqual({
      db: UNKNOWN_DB,
      source: 'unknown',
    })
    expect(noiseLevelDb({})).toEqual({ db: UNKNOWN_DB, source: 'unknown' })
  })

  it('lists each code once', () => {
    const codes = TYPE_LEVELS.map((r) => r.code)
    expect(new Set(codes).size).toBe(codes.length)
  })
})
