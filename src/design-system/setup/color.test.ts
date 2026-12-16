import { describe, expect, it } from 'vitest'
import { contrast, hexToOklch, isHex, oklchToHex, shade } from './color'

describe('color math', () => {
  it('round-trips hex through OKLCH', () => {
    for (const hex of ['#4f46e5', '#ffffff', '#18181b', '#dc2626', '#16a34a', '#d97706']) {
      expect(oklchToHex(hexToOklch(hex))).toBe(hex)
    }
  })

  it('computes WCAG contrast', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrast('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
    expect(contrast('#4f46e5', '#ffffff')).toBeCloseTo(6.29, 1)
  })

  it('shades keep the hue and move lightness the right way', () => {
    const base = hexToOklch('#4f46e5')
    const lighter = hexToOklch(shade('#4f46e5', 0.15))
    const darker = hexToOklch(shade('#4f46e5', -0.1))
    expect(lighter.l).toBeGreaterThan(base.l)
    expect(darker.l).toBeLessThan(base.l)
    expect(Math.abs(lighter.h - base.h)).toBeLessThan(3)
  })

  it('always returns a valid hex, even for out-of-gamut colors', () => {
    expect(isHex(oklchToHex({ l: 0.7, c: 0.4, h: 140 }))).toBe(true)
  })
})
