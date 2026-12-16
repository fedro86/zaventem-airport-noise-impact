import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { CATEGORY_LEVELS, TYPE_LEVELS, UNKNOWN_DB, noiseLevelDb } from '@/domain/noiseLevels'

const all = [...Object.values(TYPE_LEVELS), ...Object.values(CATEGORY_LEVELS)].map((r) => r.db)
const typeCodes = Object.keys(TYPE_LEVELS)

describe('noiseLevelDb', () => {
  test.prop([fc.option(fc.string({ maxLength: 6 })), fc.option(fc.integer({ min: -5, max: 30 }))])(
    'is always a level of the table, or UNKNOWN_DB',
    (typeCode, category) => {
      const db = noiseLevelDb(typeCode, category)
      expect([...all, UNKNOWN_DB]).toContain(db)
    },
  )

  test.prop([fc.constantFrom(...typeCodes), fc.option(fc.integer({ min: 0, max: 20 }))])(
    'a known type code wins over the category, whatever its case',
    (code, category) => {
      expect(noiseLevelDb(code.toLowerCase(), category)).toBe(TYPE_LEVELS[code]!.db)
    },
  )

  test.prop([fc.integer({ min: 0, max: 20 })])(
    'without a type code, the category decides',
    (category) => {
      expect(noiseLevelDb(null, category)).toBe(CATEGORY_LEVELS[category]?.db ?? UNKNOWN_DB)
    },
  )

  it('knows nothing: UNKNOWN_DB', () => {
    expect(noiseLevelDb(null, null)).toBe(UNKNOWN_DB)
    expect(noiseLevelDb('ZZZZ', 0)).toBe(UNKNOWN_DB)
  })

  it('a heavy is louder than a light aircraft', () => {
    expect(noiseLevelDb(null, 6)).toBeGreaterThan(noiseLevelDb(null, 2))
    expect(noiseLevelDb('B744', null)).toBeGreaterThan(noiseLevelDb('A20N', null))
  })
})
