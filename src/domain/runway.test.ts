import { describe, expect, it } from 'vitest'
import { headwindKt, runwayHint } from '@/domain/runway'

describe('headwindKt', () => {
  it('is the full speed straight down the runway, negative from behind', () => {
    expect(headwindKt(245, 245, 10)).toBeCloseTo(10)
    expect(headwindKt(245, 65, 10)).toBeCloseTo(-10)
    expect(headwindKt(245, 335, 10)).toBeCloseTo(0)
  })
})

describe('runwayHint', () => {
  it('keeps 25 under 3 kt, whatever the direction', () => {
    expect(runwayHint(65, 2.9)?.runway).toBe('25')
    expect(runwayHint(65, 2.9)?.reason).toMatch(/Light wind/)
  })

  it('keeps 25 in the usual south-west wind', () => {
    expect(runwayHint(230, 15)?.runway).toBe('25')
    // 210° 11.7 kt: 19 gets 1.7 kt more headwind, within the 2 kt margin.
    expect(runwayHint(210, 11.7)?.runway).toBe('25')
  })

  it('keeps 25 in a light crosswind when no runway gains more than 2 kt', () => {
    // 330° 3 kt: 25 has 0.3 kt headwind, 01 has 2.1 kt (1.9 kt more).
    expect(runwayHint(330, 3)?.runway).toBe('25')
  })

  it('applies the 2 kt margin even when the tailwind on 25 is under 5 kt', () => {
    // 65° 4 kt: 4 kt tailwind on 25 is allowed, but 07 has 8 kt more headwind.
    const hint = runwayHint(65, 4)!
    expect(hint.runway).toBe('07')
    expect(hint.reason).toMatch(/more headwind than on 25/)
  })

  it('moves to 07 with more than 5 kt of tailwind on 25', () => {
    const hint = runwayHint(65, 6)!
    expect(hint.runway).toBe('07')
    expect(hint.reason).toMatch(/6 kt tailwind on 25/)
    expect(runwayHint(70, 14)?.runway).toBe('07')
  })

  it('leaves 25 when another runway has more than 2 kt of extra headwind', () => {
    // South wind 10 kt: 25 has 4.2 kt headwind, 19 has 9.7 kt.
    expect(runwayHint(180, 10)?.runway).toBe('19')
    // North wind: 01.
    expect(runwayHint(10, 12)?.runway).toBe('01')
  })

  it('reports headwinds on every runway', () => {
    const hint = runwayHint(245, 10)!
    expect(hint.headwinds['25']).toBe(10)
    expect(hint.headwinds['07']).toBe(-10)
  })

  it('returns null without usable wind', () => {
    expect(runwayHint(null, 10)).toBeNull()
    expect(runwayHint(200, null)).toBeNull()
    expect(runwayHint(Number.NaN, 10)).toBeNull()
    expect(runwayHint(200, -1)).toBeNull()
  })
})
