import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PLACEHOLDER_DBA,
  EMITTER_CATEGORY_NOISE,
  ICAO_TYPE_NOISE,
  NOISE_REFERENCE_ROWS,
  PLACEHOLDER_DB_DISCLAIMER,
  RELATIVE_FIELD_DISCLAIMER,
  estimateAircraftNoise,
} from '@/domain/noiseTable'

describe('noiseTable', () => {
  it('resolves known ICAO aircraft type codes case-insensitively', () => {
    const heavy = estimateAircraftNoise({ typeCode: 'b744', category: 4 })
    expect(heavy.source).toBe('type')
    expect(heavy.matchedKey).toBe('B744')
    expect(heavy.dbA).toBe(ICAO_TYPE_NOISE.B744!.dbA)
  })

  it('prefers ICAO type code over ADS-B emitter category when both are present', () => {
    const a20n = estimateAircraftNoise({ typeCode: 'A20N', category: 6 })
    expect(a20n.source).toBe('type')
    expect(a20n.dbA).toBe(ICAO_TYPE_NOISE.A20N!.dbA)
  })

  it('falls back to ADS-B emitter category when type code is absent or unknown', () => {
    const heavyCat = estimateAircraftNoise({ typeCode: null, category: 6 })
    expect(heavyCat.source).toBe('category')
    expect(heavyCat.matchedKey).toBe('Cat 6')
    expect(heavyCat.dbA).toBe(EMITTER_CATEGORY_NOISE[6]!.dbA)

    const lightCat = estimateAircraftNoise({ typeCode: 'ZZZZ', category: 2 })
    expect(lightCat.source).toBe('category')
    expect(lightCat.dbA).toBe(EMITTER_CATEGORY_NOISE[2]!.dbA)
    expect(heavyCat.dbA).toBeGreaterThan(lightCat.dbA)
  })

  it('uses the neutral placeholder default when neither type nor category matches', () => {
    const unknown = estimateAircraftNoise({ typeCode: null, category: 99 })
    expect(unknown.source).toBe('fallback')
    expect(unknown.dbA).toBe(DEFAULT_PLACEHOLDER_DBA)
  })

  it('exposes compact reference rows and explicit non-measurement disclaimers', () => {
    expect(NOISE_REFERENCE_ROWS.length).toBeGreaterThanOrEqual(8)
    expect(NOISE_REFERENCE_ROWS.some((r) => r.kind === 'category')).toBe(true)
    expect(NOISE_REFERENCE_ROWS.some((r) => r.kind === 'type')).toBe(true)
    expect(PLACEHOLDER_DB_DISCLAIMER.toLowerCase()).toContain('not acoustic measurements')
    expect(RELATIVE_FIELD_DISCLAIMER.toLowerCase()).toContain('not a regulatory noise contour')
  })
})
