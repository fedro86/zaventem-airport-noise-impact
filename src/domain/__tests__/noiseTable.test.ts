import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PLACEHOLDER_DBA,
  EMITTER_CATEGORY_NOISE_TABLE,
  ICAO_TYPE_NOISE_TABLE,
  lookupEmitterCategoryNoise,
  lookupIcaoTypeNoise,
  NOISE_TABLE_DISCLAIMER,
  resolveNoiseEstimate
} from '../noiseTable'

describe('Placeholder dB(A) noise lookup table', () => {
  it('matches common ICAO aircraft types case-insensitively and preserves heavy > narrowbody > light ordering', () => {
    const b744 = lookupIcaoTypeNoise(' b744 ')
    const a320 = lookupIcaoTypeNoise('a320')
    const c172 = lookupIcaoTypeNoise('C172')

    expect(b744).not.toBeNull()
    expect(a320).not.toBeNull()
    expect(c172).not.toBeNull()
    expect(b744!.placeholderDbA).toBeGreaterThan(a320!.placeholderDbA)
    expect(a320!.placeholderDbA).toBeGreaterThan(c172!.placeholderDbA)
  })

  it('matches OpenSky ADS-B emitter categories', () => {
    const heavy = lookupEmitterCategoryNoise(6)
    const light = lookupEmitterCategoryNoise(2)
    expect(heavy?.label).toContain('Heavy')
    expect(light?.label).toContain('Light')
    expect(heavy!.placeholderDbA).toBeGreaterThan(light!.placeholderDbA)
    expect(lookupEmitterCategoryNoise(999)).toBeNull()
    expect(lookupEmitterCategoryNoise(null)).toBeNull()
  })

  it('resolves priority: ICAO type > informative emitter category > default placeholder', () => {
    const fromIcao = resolveNoiseEstimate({ icaoType: 'B77W', emitterCategory: 2 })
    expect(fromIcao.source).toBe('icao_type')
    expect(fromIcao.matchedCode).toBe('B77W')
    expect(fromIcao.dbA).toBe(90)

    const fromCat = resolveNoiseEstimate({ icaoType: 'ZZZZ', emitterCategory: 6 })
    expect(fromCat.source).toBe('emitter_category')
    expect(fromCat.matchedCode).toBe('CAT 6')
    expect(fromCat.dbA).toBe(90)

    // Uninformative category 0 / 1 falls through to default
    const fromCatZero = resolveNoiseEstimate({ icaoType: null, emitterCategory: 0 })
    expect(fromCatZero.source).toBe('default')
    expect(fromCatZero.dbA).toBe(DEFAULT_PLACEHOLDER_DBA)

    const fallback = resolveNoiseEstimate({})
    expect(fallback.source).toBe('default')
    expect(fallback.dbA).toBe(DEFAULT_PLACEHOLDER_DBA)
  })

  it('exposes non-empty reference tables and explicitly disclaims non-measurement status', () => {
    expect(ICAO_TYPE_NOISE_TABLE.length).toBeGreaterThanOrEqual(20)
    expect(EMITTER_CATEGORY_NOISE_TABLE.length).toBeGreaterThanOrEqual(10)
    expect(NOISE_TABLE_DISCLAIMER.toLowerCase()).toContain('not acoustic measurements')
  })
})
