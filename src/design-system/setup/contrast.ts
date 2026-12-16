/**
 * The semantic color pairs that must stay readable, in both themes.
 * Checked by src/__tests__/contrast.test.ts (from the CSS files) and shown live in the Setup tab.
 */
import { contrast } from './color'

export interface ContrastPair {
  fg: string
  bg: string
  min: number
  why: string
}

/** 4.5:1 is WCAG AA for body text; 3:1 is AA for large text and UI parts. */
export const CONTRAST_PAIRS: ContrastPair[] = [
  { fg: '--color-text', bg: '--color-bg', min: 4.5, why: 'body text' },
  { fg: '--color-text', bg: '--color-surface', min: 4.5, why: 'text on cards' },
  { fg: '--color-text-muted', bg: '--color-bg', min: 4.5, why: 'secondary text' },
  { fg: '--color-text-muted', bg: '--color-surface', min: 4.5, why: 'secondary text on cards' },
  { fg: '--color-text', bg: '--color-nav-bg', min: 4.5, why: 'sidebar text' },
  { fg: '--color-text-muted', bg: '--color-nav-bg', min: 4.5, why: 'sidebar items' },
  { fg: '--color-primary', bg: '--color-nav-active-bg', min: 4.5, why: 'active sidebar item' },
  { fg: '--color-on-primary', bg: '--color-primary', min: 4.5, why: 'primary button label' },
  { fg: '--color-on-secondary', bg: '--color-secondary', min: 4.5, why: 'secondary button label' },
  { fg: '--color-on-accent', bg: '--color-accent', min: 4.5, why: 'accent button label' },
  ...(['primary', 'secondary', 'accent', 'success', 'warning', 'danger'] as const).map((name) => ({
    fg: `--color-${name}-text`,
    bg: '--color-bg',
    min: 4.5,
    why: `${name} text (outline, soft, ghost, link)`,
  })),
  { fg: '--color-on-success', bg: '--color-success', min: 4.5, why: 'success button label' },
  { fg: '--color-on-warning', bg: '--color-warning', min: 4.5, why: 'warning button label' },
  { fg: '--color-on-danger', bg: '--color-danger', min: 4.5, why: 'danger button label' },
  { fg: '--color-primary', bg: '--color-bg', min: 4.5, why: 'links and primary text' },
  { fg: '--color-success', bg: '--color-bg', min: 3, why: 'status color (UI)' },
  { fg: '--color-warning', bg: '--color-bg', min: 3, why: 'status color (UI)' },
  { fg: '--color-danger', bg: '--color-bg', min: 3, why: 'status color (UI)' },
  { fg: '--color-focus-ring', bg: '--color-bg', min: 3, why: 'focus ring' },
  { fg: '--color-on-runway-sign', bg: '--color-runway-sign', min: 4.5, why: 'runway tag numerals' },
]

export interface ContrastResult extends ContrastPair {
  ratio: number
  ok: boolean
}

/** Rates every pair; `resolve` turns a token name into a #rrggbb color. */
export function checkContrast(resolve: (token: string) => string): ContrastResult[] {
  return CONTRAST_PAIRS.map((pair) => {
    const ratio = contrast(resolve(pair.fg), resolve(pair.bg))
    return { ...pair, ratio, ok: ratio >= pair.min }
  })
}
