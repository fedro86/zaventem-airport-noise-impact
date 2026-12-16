import { describe, expect, it } from 'vitest'
import {
  FONTS,
  PAIRINGS,
  fontById,
  fontByStack,
  packagesFor,
  typographyAdvice,
  type TypeChoices,
} from './fonts'

const stack = (id: string) => fontById(id)!.stack
const base: TypeChoices = {
  fontHeading: stack('inter'),
  fontSans: stack('inter'),
  fontMono: stack('system-mono'),
  headingWeight: 600,
  headingTracking: '-0.02em',
  baseSize: 16,
  scaleRatio: 1.25,
  leading: 1.5,
}
const texts = (c: Partial<TypeChoices>) => typographyAdvice({ ...base, ...c }).map((a) => a.text)
const warnings = (c: Partial<TypeChoices>) =>
  typographyAdvice({ ...base, ...c }).filter((a) => a.level === 'warn')

describe('font catalogue', () => {
  it('pairings name fonts of the catalogue, in a fitting role', () => {
    for (const p of PAIRINGS) {
      expect(fontById(p.heading), p.id).toBeDefined()
      expect(fontById(p.body)?.category, p.id).not.toBe('display')
      expect(fontById(p.mono)?.category, p.id).toBe('mono')
    }
  })

  it('finds a font back from its stack, whatever the quotes', () => {
    for (const f of FONTS) expect(fontByStack(f.stack.replace(/'/g, '"'))?.id).toBe(f.id)
    expect(fontByStack('Comic Sans MS, cursive')).toBeUndefined()
  })

  it('lists each web font package once, none for system stacks', () => {
    expect(packagesFor([stack('inter'), stack('inter'), stack('system-mono')])).toEqual([
      '@fontsource-variable/inter',
    ])
  })

  it('no pairing triggers a warning', () => {
    for (const p of PAIRINGS) {
      const c = {
        fontHeading: stack(p.heading),
        fontSans: stack(p.body),
        fontMono: stack(p.mono),
        headingWeight: p.headingWeight,
        headingTracking: p.headingTracking,
      }
      expect(warnings(c), p.id).toEqual([])
    }
  })
})

describe('typography advice', () => {
  it('warns about a display face for body text', () => {
    expect(warnings({ fontSans: stack('playfair-display') })[0]?.text).toContain('display face')
  })

  it('warns about two similar but different families', () => {
    expect(warnings({ fontHeading: stack('dm-sans') })[0]?.text).toContain('both sans')
  })

  it('welcomes a contrast pairing', () => {
    expect(texts({ fontHeading: stack('source-serif-4') }).join()).toContain('Contrast pairing')
  })

  it('asks for heavier headings when one family does everything', () => {
    expect(warnings({ headingWeight: 500 })[0]?.text).toContain('600+')
  })

  it('counts the web fonts to download', () => {
    const c = {
      fontHeading: stack('fraunces'),
      fontSans: stack('inter'),
      fontMono: stack('jetbrains-mono'),
    }
    expect(
      warnings(c)
        .map((a) => a.text)
        .join(),
    ).toContain('3 web fonts')
  })

  it('flags small body text and comments on the scale and line height', () => {
    expect(warnings({ baseSize: 15 })[0]?.text).toContain('under 16px')
    expect(texts({ scaleRatio: 1.333 }).join()).toContain('large scale')
    expect(texts({ fontSans: stack('literata'), leading: 1.4 }).join()).toContain('1.5–1.7')
  })
})
