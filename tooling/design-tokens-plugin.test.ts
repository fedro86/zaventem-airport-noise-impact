import { describe, expect, it } from 'vitest'
import {
  applyThemeTokens,
  applyTokens,
  rootTokens,
  themeTokens,
  validate,
  validateThemes,
  validateFonts,
  fontsCss,
  installCommand,
} from './design-tokens-plugin'

const CSS = `/* header */
:root {
  --color-brand-500: #4f46e5;
  --color-brand-50: #eeeeff;
  --radius-md: 8px;
}

[data-theme='dark'] {
  --color-brand-500: #000000;
}
`

describe('design-tokens plugin', () => {
  it('reads only :root declarations', () => {
    expect(rootTokens(CSS)).toEqual({
      '--color-brand-500': '#4f46e5',
      '--color-brand-50': '#eeeeff',
      '--radius-md': '8px',
    })
  })

  it('rewrites the exact token, not one sharing its prefix', () => {
    const { css, applied } = applyTokens(CSS, {
      '--color-brand-50': '#ffffff',
      '--radius-md': '6px',
    })
    expect(applied).toEqual(['--color-brand-50', '--radius-md'])
    expect(rootTokens(css)).toEqual({
      '--color-brand-500': '#4f46e5',
      '--color-brand-50': '#ffffff',
      '--radius-md': '6px',
    })
    expect(css).toContain("[data-theme='dark'] {\n  --color-brand-500: #000000;")
  })

  it('ignores tokens that are not declared', () => {
    expect(applyTokens(CSS, { '--nope': '1px' }).applied).toEqual([])
  })

  it('accepts real token values', () => {
    expect(() =>
      validate({
        '--font-sans': "Inter, 'Helvetica Neue', sans-serif",
        '--shadow-md': '0 4px 12px rgb(0 0 0 / 0.1)',
        '--text-sm': '0.875rem',
        '--easing-standard': 'cubic-bezier(0.2, 0, 0, 1)',
      }),
    ).not.toThrow()
  })

  it.each([
    ['--x', 'red; } body { display: none'],
    ['--x', '1px\n--y: 2px'],
    ['--x', 'url(<script>)'],
    ['--x', '1px /* hi */'],
    ['color', 'red'],
  ])('rejects %s: %s', (name, value) => {
    expect(() => validate({ [name]: value })).toThrow()
  })

  const THEMES = `:root,
[data-theme='light'] {
  --color-on-accent: var(--color-neutral-0);
  --color-accent: var(--color-accent-500);
}

[data-theme='dark'] {
  --color-on-accent: var(--color-neutral-0);
}
`

  it('rewrites a semantic token in one theme only', () => {
    const { css, applied } = applyThemeTokens(THEMES, 'dark', {
      '--color-on-accent': 'var(--color-neutral-950)',
    })
    expect(applied).toEqual(['--color-on-accent'])
    expect(themeTokens(css, 'dark')['--color-on-accent']).toBe('var(--color-neutral-950)')
    expect(themeTokens(css, 'light')['--color-on-accent']).toBe('var(--color-neutral-0)')
  })

  it('lets theme tokens point only at palette tokens', () => {
    expect(() =>
      validateThemes({ light: { '--color-on-accent': 'var(--color-neutral-950)' } }),
    ).not.toThrow()
    expect(() => validateThemes({ light: { '--color-on-accent': '#000000' } })).toThrow()
    expect(() => validateThemes({ sepia: {} })).toThrow()
  })

  it('installs only font packages from the catalogue', () => {
    expect(validateFonts(['@fontsource-variable/inter', '@fontsource-variable/inter'])).toEqual([
      '@fontsource-variable/inter',
    ])
    expect(validateFonts(undefined)).toBeUndefined()
    expect(() => validateFonts(['left-pad'])).toThrow()
    expect(() => validateFonts(['@fontsource-variable/inter; rm -rf /'])).toThrow()
  })

  it('writes one import per font and installs with the project package manager', () => {
    expect(fontsCss(['@fontsource-variable/inter'])).toContain(
      "@import '@fontsource-variable/inter';",
    )
    expect(fontsCss([])).not.toContain('@import')
    expect(installCommand('/nonexistent', ['@fontsource-variable/inter'])).toEqual([
      'npm',
      ['install', '@fontsource-variable/inter'],
    ])
  })
})
