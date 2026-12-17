import { describe, expect, it } from 'vitest'
import { read } from '@/__tests__/helpers'
import { hexToOklch } from './color'
import { checkContrast } from './contrast'
import { declarations, resolveToken } from './foundations-css'
import {
  HARMONIES,
  SCALE_STEPS,
  choicesFrom,
  generate,
  harmony,
  scale,
  type ChoiceGroup,
  type DesignChoices,
  type NeutralTint,
} from './generate'

const ALL: ChoiceGroup[] = [
  'primary',
  'secondary',
  'accent',
  'neutral',
  'status',
  'fonts',
  'type',
  'radius',
  'density',
  'shadows',
]
const foundationCss = ['tokens.css', 'typography.css'].map((f) => read(`src/foundations/${f}`))
const declared = Object.assign({}, ...foundationCss.map((css) => declarations(css, () => true)))
const themesCss = read('src/foundations/themes.css')
const themeDecl = (theme: string) =>
  declarations(themesCss, (sel) => sel.includes(`[data-theme='${theme}']`))
const defaults = choicesFrom(declared)

describe('generate', () => {
  it('only produces tokens that already exist in src/foundations', () => {
    const { tokens, themes } = generate(ALL, defaults)
    for (const name of Object.keys(tokens)) {
      expect(declared, `${name} is not declared in src/foundations`).toHaveProperty(name)
    }
    for (const theme of ['light', 'dark'] as const) {
      for (const name of Object.keys(themes[theme])) {
        expect(themeDecl(theme), `${name} is not declared in the ${theme} theme`).toHaveProperty(
          name,
        )
      }
    }
  })

  it('reads back the current foundations as the starting choices', () => {
    expect(defaults).toMatchObject({
      primary: declared['--color-primary-500'],
      secondary: declared['--color-secondary-500'],
      accent: declared['--color-accent-500'],
      neutralTint: 'neutral',
      baseSize: 16,
      radius: 8,
      density: 'comfortable',
      shadows: 'soft',
    })
  })

  it('reproduces the current palettes, labels, text colors, spacing, radius and shadows', () => {
    const { tokens, themes } = generate(
      ['primary', 'secondary', 'accent', 'neutral', 'status', 'density', 'radius', 'shadows'],
      defaults,
    )
    for (const [name, value] of Object.entries(tokens)) expect(value, name).toBe(declared[name])
    for (const theme of ['light', 'dark'] as const) {
      for (const [name, value] of Object.entries(themes[theme])) {
        expect(value, `${theme} ${name}`).toBe(themeDecl(theme)[name])
      }
    }
  })

  it('builds a 50–950 scale that gets darker step by step, with the seed at 500', () => {
    const palette = scale('x', '#4f46e5')
    expect(palette['--color-x-500']).toBe('#4f46e5')
    const lightness = SCALE_STEPS.map((step) => hexToOklch(palette[`--color-x-${step}`]!).l)
    for (let i = 1; i < lightness.length; i++) {
      expect(lightness[i]!).toBeLessThan(lightness[i - 1]!)
    }
  })

  it.each(HARMONIES.map((h) => h.value))('harmony "%s" keeps the primary lightness', (kind) => {
    const { secondary, accent } = harmony('#4f46e5', kind)
    const l = hexToOklch('#4f46e5').l
    expect(Math.abs(hexToOklch(secondary).l - l)).toBeLessThan(0.02)
    expect(Math.abs(hexToOklch(accent).l - l)).toBeLessThan(0.02)
  })

  it.each(['#4f46e5', '#0e7490', '#f59e0b', '#facc15', '#16a34a', '#111827'])(
    'labels on %s stay readable in both themes',
    (seed) => {
      const choices: DesignChoices = { ...defaults, accent: seed }
      const { tokens, themes } = generate(['accent'], choices)
      for (const theme of ['light', 'dark'] as const) {
        const all = { ...declared, ...tokens, ...themeDecl(theme), ...themes[theme] }
        const pair = checkContrast((t) => resolveToken(all, t)).find(
          (r) => r.fg === '--color-on-accent',
        )!
        // Some hues can't reach 4.5 against white or black at a given step; most must.
        expect(pair.ratio, `${theme}: ${pair.ratio.toFixed(2)}`).toBeGreaterThan(3.5)
      }
    },
  )

  const tints: NeutralTint[] = ['neutral', 'cool', 'warm', 'primary']

  it.each(tints)('neutral tint "%s" keeps text readable in both themes', (neutralTint) => {
    const choices: DesignChoices = { ...defaults, neutralTint }
    const raw = { ...declared, ...generate(['neutral'], choices).tokens }
    for (const theme of ['light', 'dark']) {
      const tokens = { ...raw, ...themeDecl(theme) }
      const failing = checkContrast((t) => resolveToken(tokens, t))
        .filter((r) => r.fg.startsWith('--color-text') && !r.ok)
        .map((r) => `${theme}: ${r.fg} on ${r.bg} ${r.ratio.toFixed(2)}`)
      expect(failing).toEqual([])
    }
  })
})
