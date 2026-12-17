/**
 * Turns the few choices made in the Setup tab into concrete foundation tokens.
 * Every generated name already exists in src/foundations/*.css: the setup changes values,
 * never the token set, so components and the board keep working.
 *
 * Palettes are full 50–950 scales in OKLCH: the chosen color sits at 500, lighter steps climb
 * towards white and darker ones towards a near-black of the same hue, with chroma easing off
 * at both ends so tints don't turn neon and shades don't turn muddy.
 */
import { contrast, hexToOklch, oklchToHex } from './color'
import { fontById } from './fonts'

export type NeutralTint = 'neutral' | 'cool' | 'warm' | 'primary'
export type Density = 'compact' | 'comfortable' | 'spacious'
export type ShadowStyle = 'flat' | 'soft' | 'strong'
export type Harmony = 'analogous' | 'complementary' | 'split' | 'triadic'

export interface DesignChoices {
  primary: string
  secondary: string
  accent: string
  neutralTint: NeutralTint
  success: string
  warning: string
  danger: string
  /** Body text stack (--font-sans). */
  fontSans: string
  /** Heading stack (--font-heading). */
  fontHeading: string
  fontMono: string
  headingWeight: number
  /** Letter-spacing of headings, e.g. -0.02em. */
  headingTracking: string
  /** Body line height (--leading-normal). */
  leading: number
  /** Body text size in px. */
  baseSize: number
  /** Ratio between two steps of the type scale. */
  scaleRatio: number
  /** --radius-md in px; sm and lg derive from it. */
  radius: number
  density: Density
  shadows: ShadowStyle
}

export type ChoiceGroup =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'neutral'
  | 'status'
  | 'fonts'
  | 'type'
  | 'radius'
  | 'density'
  | 'shadows'

export type Tokens = Record<string, string>
export type ThemeName = 'light' | 'dark'

/** Raw tokens (tokens.css, typography.css) and per-theme semantic values (themes.css). */
export interface Generated {
  tokens: Tokens
  themes: Record<ThemeName, Tokens>
}

export const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
export const BRAND_SCALES = ['primary', 'secondary', 'accent'] as const

export const SCALE_RATIOS = [
  { label: 'Minor second (1.067)', value: 1.067 },
  { label: 'Major second (1.125)', value: 1.125 },
  { label: 'Minor third (1.2)', value: 1.2 },
  { label: 'Major third (1.25)', value: 1.25 },
  { label: 'Perfect fourth (1.333)', value: 1.333 },
]

export const HARMONIES: { value: Harmony; label: string }[] = [
  { value: 'analogous', label: 'Analogous' },
  { value: 'complementary', label: 'Complementary' },
  { value: 'split', label: 'Split complementary' },
  { value: 'triadic', label: 'Triadic' },
]

const round = (n: number, digits = 3) => Number(n.toFixed(digits))
const rem = (px: number) => `${round(px / 16)}rem`

// ── Palettes ───────────────────────────────────────────────────────────────

/** How far each step moves from the seed towards white (lighter) or near-black (darker). */
const LIGHTER: Record<number, { t: number; c: number }> = {
  400: { t: 0.18, c: 0.95 },
  300: { t: 0.4, c: 0.8 },
  200: { t: 0.62, c: 0.55 },
  100: { t: 0.82, c: 0.3 },
  50: { t: 0.93, c: 0.15 },
}
const DARKER: Record<number, { t: number; c: number }> = {
  600: { t: 0.17, c: 0.95 },
  700: { t: 0.36, c: 0.85 },
  800: { t: 0.55, c: 0.72 },
  900: { t: 0.75, c: 0.6 },
  950: { t: 0.88, c: 0.5 },
}
const WHITE_L = 0.975
const BLACK_L = 0.2

/** A full 50–950 scale with `seed` at 500. */
export function scale(name: string, seed: string): Tokens {
  const base = hexToOklch(seed)
  const out: Tokens = {}
  for (const step of SCALE_STEPS) {
    let color = base
    const up = LIGHTER[step]
    const down = DARKER[step]
    if (up) color = { l: base.l + (WHITE_L - base.l) * up.t, c: base.c * up.c, h: base.h }
    if (down) color = { l: base.l - (base.l - BLACK_L) * down.t, c: base.c * down.c, h: base.h }
    out[`--color-${name}-${step}`] = oklchToHex(color)
  }
  return out
}

/** OKLCH lightness of each neutral step; 500 keeps muted text at AA on light surfaces. */
const NEUTRAL_L: Record<number, number> = {
  50: 0.985,
  100: 0.967,
  200: 0.922,
  300: 0.87,
  400: 0.71,
  500: 0.53,
  600: 0.45,
  700: 0.37,
  800: 0.28,
  900: 0.21,
  950: 0.15,
}

const TINTS: Record<Exclude<NeutralTint, 'primary'>, { c: number; h: number }> = {
  neutral: { c: 0.004, h: 286 },
  cool: { c: 0.014, h: 250 },
  warm: { c: 0.012, h: 70 },
}

function tintOf(choices: DesignChoices) {
  return choices.neutralTint === 'primary'
    ? { c: 0.018, h: hexToOklch(choices.primary).h }
    : TINTS[choices.neutralTint]
}

/** Grays carry a whisper of a hue, so the darkest one is a "rich black", never #000. */
export function neutralTokens(choices: DesignChoices): Tokens {
  const tint = tintOf(choices)
  const out: Tokens = { '--color-neutral-0': '#ffffff' }
  for (const step of SCALE_STEPS) {
    // Less chroma near white, so light surfaces stay clean.
    const c = tint.c * (step <= 100 ? 0.6 : 1)
    out[`--color-neutral-${step}`] = oklchToHex({ l: NEUTRAL_L[step]!, c, h: tint.h })
  }
  return out
}

export const STATUS_SCALES = ['success', 'warning', 'danger'] as const

/** Status colors get full 50–950 scales too, so text and soft backgrounds have steps to use. */
export function statusTokens(choices: DesignChoices): Tokens {
  return Object.assign({}, ...STATUS_SCALES.map((name) => scale(name, choices[name])))
}

/** Secondary and accent colors that sit well with the primary (same lightness, rotated hue). */
export function harmony(primary: string, kind: Harmony): { secondary: string; accent: string } {
  const base = hexToOklch(primary)
  const turn = (deg: number, chroma = 1) =>
    oklchToHex({ l: base.l, c: base.c * chroma, h: (base.h + deg + 360) % 360 })
  const [s, a] = (
    {
      analogous: [-30, 35],
      complementary: [180, 150],
      split: [150, 210],
      triadic: [120, 240],
    } satisfies Record<Harmony, [number, number]>
  )[kind]
  return { secondary: turn(s, 0.9), accent: turn(a, 1.1) }
}

// ── Theme pairing ──────────────────────────────────────────────────────────

/** The fill step each theme uses (themes.css maps --color-X onto it). */
const BRAND_FILL: Record<ThemeName, number> = { light: 500, dark: 300 }
const STATUS_FILL: Record<ThemeName, number> = { light: 500, dark: 400 }

/** Picks the more readable label color (white or the darkest neutral) for a fill. */
function onColor(fill: string, darkest: string): string {
  return contrast(fill, '#ffffff') >= contrast(fill, darkest)
    ? 'var(--color-neutral-0)'
    : 'var(--color-neutral-950)'
}

/** Text in a color (outline, soft, ghost, link variants; links) needs more contrast than a fill. */
const TEXT_TARGET = 5 // AA is 4.5; the margin covers soft (10% tinted) backgrounds.

/** The backgrounds themes.css uses: --color-bg is neutral-0 (light) and neutral-900 (dark). */
function backgrounds(choices: DesignChoices): Record<ThemeName, string> {
  const neutral = neutralTokens(choices)
  return { light: neutral['--color-neutral-0']!, dark: neutral['--color-neutral-900']! }
}

/**
 * --color-X-text: the step nearest the fill that reads on the page background, going darker in
 * the light theme and lighter in the dark one. Falls back to the far end of the scale.
 */
function textTokens(
  name: string,
  palette: Tokens,
  choices: DesignChoices,
  fill: Record<ThemeName, number>,
) {
  const bg = backgrounds(choices)
  const themes = { light: {} as Tokens, dark: {} as Tokens }
  for (const theme of ['light', 'dark'] as const) {
    const steps = SCALE_STEPS.filter((s) =>
      theme === 'light' ? s >= fill[theme] : s <= fill[theme],
    )
    if (theme === 'dark') steps.reverse()
    const step =
      steps.find((s) => contrast(palette[`--color-${name}-${s}`]!, bg[theme]) >= TEXT_TARGET) ??
      steps.at(-1)!
    themes[theme][`--color-${name}-text`] = `var(--color-${name}-${step})`
  }
  return themes
}

const merge = (...all: Record<ThemeName, Tokens>[]) => ({
  light: Object.assign({}, ...all.map((t) => t.light)) as Tokens,
  dark: Object.assign({}, ...all.map((t) => t.dark)) as Tokens,
})

function labelTokens(
  name: string,
  palette: Tokens,
  choices: DesignChoices,
  fill: Record<ThemeName, number>,
) {
  const darkest = neutralTokens(choices)['--color-neutral-950']!
  const themes = { light: {} as Tokens, dark: {} as Tokens }
  for (const theme of ['light', 'dark'] as const) {
    const color = palette[`--color-${name}-${fill[theme]}`]!
    themes[theme][`--color-on-${name}`] = onColor(color, darkest)
  }
  return themes
}

// ── Other groups ───────────────────────────────────────────────────────────

export function typeTokens(choices: DesignChoices): Tokens {
  const { baseSize: base, scaleRatio: r } = choices
  return {
    '--text-xs': rem(base / r ** 2),
    '--text-sm': rem(base / r),
    '--text-md': rem(base),
    '--text-lg': rem(base * r),
    '--text-xl': rem(base * r ** 2),
    '--text-2xl': rem(base * r ** 3),
    // Hero and landing headlines: a clear jump above the page title, whatever the ratio.
    '--text-display': rem(base * r ** 3 * 1.75),
  }
}

export function radiusTokens(choices: DesignChoices): Tokens {
  const md = Math.max(0, Math.round(choices.radius))
  return {
    '--radius-sm': `${Math.round(md / 2)}px`,
    '--radius-md': `${md}px`,
    '--radius-lg': `${Math.round(md * 1.5)}px`,
  }
}

const DENSITY_FACTOR: Record<Density, number> = { compact: 0.875, comfortable: 1, spacious: 1.125 }

export function densityTokens(choices: DesignChoices): Tokens {
  const unit = 4 * DENSITY_FACTOR[choices.density]
  return Object.fromEntries(
    [1, 2, 3, 4, 6, 8, 12].map((step) => [`--space-${step}`, rem(unit * step)]),
  )
}

const SHADOW_FACTOR: Record<ShadowStyle, number> = { flat: 0, soft: 1, strong: 1.8 }

/** Shadows are tinted with the darkest neutral rather than pure black: softer, more natural. */
export function shadowTokens(choices: DesignChoices): Tokens {
  const f = SHADOW_FACTOR[choices.shadows]
  if (f === 0) return { '--shadow-sm': 'none', '--shadow-md': 'none', '--shadow-lg': 'none' }
  const ink = (percent: number) =>
    `color-mix(in oklab, var(--color-neutral-950) ${round(percent * f, 1)}%, transparent)`
  return {
    '--shadow-sm': `0 1px 2px ${ink(6)}`,
    '--shadow-md': `0 4px 12px ${ink(10)}`,
    '--shadow-lg': `0 12px 32px ${ink(16)}`,
  }
}

// ── Assembly ───────────────────────────────────────────────────────────────

/** Tokens for the given groups only: untouched groups keep their hand-written values. */
export function generate(groups: Iterable<ChoiceGroup>, choices: DesignChoices): Generated {
  const out: Generated = { tokens: {}, themes: { light: {}, dark: {} } }
  const add = (tokens: Tokens, themes?: Record<ThemeName, Tokens>) => {
    Object.assign(out.tokens, tokens)
    if (themes) {
      Object.assign(out.themes.light, themes.light)
      Object.assign(out.themes.dark, themes.dark)
    }
  }
  for (const group of groups) {
    switch (group) {
      case 'primary':
      case 'secondary':
      case 'accent': {
        const palette = scale(group, choices[group])
        add(
          palette,
          merge(
            labelTokens(group, palette, choices, BRAND_FILL),
            textTokens(group, palette, choices, BRAND_FILL),
          ),
        )
        break
      }
      case 'neutral': {
        add(neutralTokens(choices))
        // The page background changed: the text steps of every color may need to move.
        for (const name of [...BRAND_SCALES, ...STATUS_SCALES]) {
          const fill = (BRAND_SCALES as readonly string[]).includes(name) ? BRAND_FILL : STATUS_FILL
          add({}, textTokens(name, scale(name, choices[name]), choices, fill))
        }
        break
      }
      case 'status': {
        const tokens = statusTokens(choices)
        for (const name of STATUS_SCALES) {
          add(
            tokens,
            merge(
              labelTokens(name, tokens, choices, STATUS_FILL),
              textTokens(name, tokens, choices, STATUS_FILL),
            ),
          )
        }
        break
      }
      case 'fonts':
        add({
          '--font-sans': choices.fontSans,
          '--font-heading': choices.fontHeading,
          '--font-mono': choices.fontMono,
          '--weight-heading': String(choices.headingWeight),
          '--tracking-heading': choices.headingTracking,
        })
        break
      case 'type':
        add({ ...typeTokens(choices), '--leading-normal': String(choices.leading) })
        break
      case 'radius':
        add(radiusTokens(choices))
        break
      case 'density':
        add(densityTokens(choices))
        break
      case 'shadows':
        add(shadowTokens(choices))
        break
    }
  }
  return out
}

/** Best guess of the current choices from the resolved token values (used as the form's start). */
export function choicesFrom(current: Tokens): DesignChoices {
  const px = (value: string | undefined, fallback: number) => {
    if (!value) return fallback
    const n = parseFloat(value)
    return value.trim().endsWith('rem') ? n * 16 : Number.isFinite(n) ? n : fallback
  }
  const hex = (name: string, fallback: string) =>
    /^#[0-9a-f]{6}$/i.test(current[name] ?? '') ? current[name]!.toLowerCase() : fallback
  const space4 = px(current['--space-4'], 16)
  const density: Density = space4 < 15 ? 'compact' : space4 > 17 ? 'spacious' : 'comfortable'
  const md = current['--shadow-md'] ?? ''
  const shadowStrength = Number(/([\d.]+)%/.exec(md)?.[1] ?? 10)
  const shadows: ShadowStyle = md === 'none' ? 'flat' : shadowStrength > 14 ? 'strong' : 'soft'
  const base = px(current['--text-md'], 16)
  const lg = px(current['--text-lg'], base * 1.125)
  const ratio = SCALE_RATIOS.reduce((best, r) =>
    Math.abs(r.value - lg / base) < Math.abs(best.value - lg / base) ? r : best,
  ).value
  const primary = hex('--color-primary-500', '#4f46e5')
  return {
    primary,
    secondary: hex('--color-secondary-500', '#0e7490'),
    accent: hex('--color-accent-500', '#f59e0b'),
    neutralTint: tintFrom(hex('--color-neutral-500', '#6e6e78'), primary),
    success: hex('--color-success-500', '#16a34a'),
    warning: hex('--color-warning-500', '#d97706'),
    danger: hex('--color-danger-500', '#dc2626'),
    fontSans: current['--font-sans'] || fontById('system-sans')!.stack,
    fontHeading:
      current['--font-heading'] || current['--font-sans'] || fontById('system-sans')!.stack,
    fontMono: current['--font-mono'] || fontById('system-mono')!.stack,
    headingWeight: Number(current['--weight-heading']) || 700,
    headingTracking: current['--tracking-heading'] || '0em',
    leading: Number(current['--leading-normal']) || 1.5,
    baseSize: base,
    scaleRatio: ratio,
    radius: px(current['--radius-md'], 8),
    density,
    shadows,
  }
}

/** Reads the neutral tint back from the mid gray's hue and chroma. */
function tintFrom(gray: string, primary: string): NeutralTint {
  const { c, h } = hexToOklch(gray)
  if (c < 0.008) return 'neutral'
  const distance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))
  if (distance(h, hexToOklch(primary).h) < 15) return 'primary'
  return h > 30 && h < 130 ? 'warm' : 'cool'
}
