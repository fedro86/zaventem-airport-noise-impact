/**
 * The product's own colors: every `--color-*` declared in themes.css that the board does not
 * already show in a curated row (surfaces, text, nav, focus, brand and status roles). A map
 * ramp or a domain status added to themes.css shows on the board (SemanticColors' "Product"
 * row) without a board edit, and the board-sync guard counts it as shown.
 */
import {
  colorRoles,
  semanticFocus,
  semanticNav,
  semanticSurfaces,
  semanticText,
} from '../mocks/foundations'
import { declarations } from '../setup/foundations-css'

const CURATED = new Set<string>([
  ...semanticSurfaces,
  ...semanticText,
  ...semanticNav,
  semanticFocus,
  ...colorRoles.flatMap((role) => [role.fill, role.hover ?? role.fill, role.on, role.text]),
])

export function productColors(themesCss: string): string[] {
  const declared = Object.keys(declarations(themesCss, () => true))
  return declared.filter(
    (token) => /^--color-[\w-]+$/.test(token) && !/-\d+$/.test(token) && !CURATED.has(token),
  )
}
