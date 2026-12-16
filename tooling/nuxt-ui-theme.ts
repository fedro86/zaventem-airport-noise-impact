/**
 * How Nuxt UI's buttons, badges and alerts take our text colors (used by vite.config.ts).
 *
 * Nuxt UI uses one variable per color for fills and colored text alike. Ours differ, chosen for
 * contrast by the board's Setup tab: the label on a solid fill (--color-on-*) and the color of
 * text on the page (--color-*-text, for outline, soft, subtle, ghost and link). The utilities
 * come from src/foundations/nuxt-ui.css, which must list these class names in `@source inline`
 * (Tailwind can't see names built here); nuxt-ui-theme.test.ts checks it.
 */

/** Nuxt UI color -> our token name. */
export const COLORS = {
  primary: 'primary',
  secondary: 'secondary',
  accent: 'accent',
  success: 'success',
  warning: 'warning',
  error: 'danger',
} as const

/** Nuxt UI's own label for primary (--ui-text-inverted) already maps to --color-on-primary. */
export const COLOR_TEXT = Object.entries(COLORS).flatMap(([color, token]) => [
  ...(color === 'primary' ? [] : [{ color, variant: 'solid', class: `text-on-${token}` }]),
  ...['outline', 'soft', 'subtle', 'ghost', 'link'].map((variant) => ({
    color,
    variant,
    class: `text-${token}-text`,
  })),
])

/** Alerts have no ghost or link variant and color their whole root (title, description, icon). */
export const ALERT_TEXT = COLOR_TEXT.filter(({ variant }) =>
  ['solid', 'outline', 'soft', 'subtle'].includes(variant),
).map(({ color, variant, class: name }) => ({ color, variant, class: { root: name } }))
