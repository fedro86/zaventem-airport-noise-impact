/**
 * Guard: the semantic colors stay readable (WCAG AA) in both themes.
 * Reads the real src/foundations/*.css; the pairs and thresholds live in
 * src/design-system/setup/contrast.ts, which the Setup tab also shows live.
 */
import { describe, expect, it } from 'vitest'
import { read } from '@/__tests__/helpers'
import { isHex } from '@/design-system/setup/color'
import { checkContrast } from '@/design-system/setup/contrast'
import { declarations, resolveToken } from '@/design-system/setup/foundations-css'

const raw = declarations(read('src/foundations/tokens.css'), (sel) => sel === ':root')
const themesCss = read('src/foundations/themes.css')

describe.each(['light', 'dark'])('contrast: %s theme', (theme) => {
  const semantic = declarations(themesCss, (sel) => sel.includes(`[data-theme='${theme}']`))
  const tokens = { ...raw, ...semantic }
  const resolve = (token: string) => {
    const value = resolveToken(tokens, token)
    if (!isHex(value)) {
      throw new Error(`${token} resolves to "${value}": palette colors must be #rrggbb`)
    }
    return value
  }

  it.each(checkContrast(resolve))('$fg on $bg ($why)', (result) => {
    expect(
      result.ok,
      `${result.fg} on ${result.bg} has contrast ${result.ratio.toFixed(2)}:1 in the ${theme} ` +
        `theme, below ${result.min}:1. Adjust the palette in src/foundations/tokens.css or the ` +
        'mapping in src/foundations/themes.css (the Setup tab of the board shows the ratios live).',
    ).toBe(true)
  })
})
