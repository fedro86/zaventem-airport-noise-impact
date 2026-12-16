/**
 * The placeholder noise table: every aircraft gets a level from the table, the type before
 * the category before the default.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { CATEGORY_LEVELS, DEFAULT_DB, TYPE_LEVELS, placeholderLevel } from '@/domain/noiseLevels'

const allLevels = [...CATEGORY_LEVELS, ...TYPE_LEVELS].map((row) => row.db)
const typeCodes = TYPE_LEVELS.map((row) => row.key)
const categories = CATEGORY_LEVELS.map((row) => Number(row.key))

describe('placeholderLevel', () => {
  test.prop([
    fc.option(fc.oneof(fc.constantFrom(...typeCodes), fc.string({ maxLength: 5 }))),
    fc.option(fc.integer({ min: -1, max: 25 })),
  ])('always gives a level from the table or the default', (typeCode, category) => {
    const { db } = placeholderLevel({ typeCode, category })
    expect([...allLevels, DEFAULT_DB]).toContain(db)
  })

  test.prop([fc.constantFrom(...TYPE_LEVELS), fc.option(fc.integer({ min: 0, max: 20 }))])(
    'a known type wins over the category, whatever its case and spacing',
    (row, category) => {
      expect(placeholderLevel({ typeCode: ` ${row.key.toLowerCase()} `, category })).toEqual({
        db: row.db,
        basis: 'type',
      })
    },
  )

  test.prop([fc.constantFrom(...categories)])(
    'a known category is used without a type',
    (category) => {
      expect(placeholderLevel({ typeCode: null, category }).basis).toBe('category')
    },
  )

  it('falls back to the default for unknown aircraft', () => {
    expect(placeholderLevel({})).toEqual({ db: DEFAULT_DB, basis: 'default' })
    expect(placeholderLevel({ typeCode: 'ZZZZ', category: 0 })).toEqual({
      db: DEFAULT_DB,
      basis: 'default',
    })
  })

  it('ranks heavies above light aircraft', () => {
    expect(placeholderLevel({ category: 6 }).db).toBeGreaterThan(
      placeholderLevel({ category: 2 }).db,
    )
    expect(placeholderLevel({ typeCode: 'B744' }).db).toBeGreaterThan(
      placeholderLevel({ typeCode: 'A20N' }).db,
    )
  })

  it('keeps table keys unique', () => {
    expect(new Set(typeCodes).size).toBe(typeCodes.length)
    expect(new Set(categories).size).toBe(categories.length)
  })
})
