/**
 * Mock/reference data for the Foundations tab.
 * Keep in sync with src/foundations/*.css whenever a token is added, renamed, or removed:
 * src/__tests__/board-sync.test.ts fails if a token declared there is missing here.
 */
/** Raw palette, one row per scale (the Foundations tab shows each step with its hex and AA label). */
export const paletteScales = [
  {
    name: 'Primary',
    tokens: [
      '--color-primary-50',
      '--color-primary-100',
      '--color-primary-200',
      '--color-primary-300',
      '--color-primary-400',
      '--color-primary-500',
      '--color-primary-600',
      '--color-primary-700',
      '--color-primary-800',
      '--color-primary-900',
      '--color-primary-950',
    ],
  },
  {
    name: 'Secondary',
    tokens: [
      '--color-secondary-50',
      '--color-secondary-100',
      '--color-secondary-200',
      '--color-secondary-300',
      '--color-secondary-400',
      '--color-secondary-500',
      '--color-secondary-600',
      '--color-secondary-700',
      '--color-secondary-800',
      '--color-secondary-900',
      '--color-secondary-950',
    ],
  },
  {
    name: 'Accent',
    tokens: [
      '--color-accent-50',
      '--color-accent-100',
      '--color-accent-200',
      '--color-accent-300',
      '--color-accent-400',
      '--color-accent-500',
      '--color-accent-600',
      '--color-accent-700',
      '--color-accent-800',
      '--color-accent-900',
      '--color-accent-950',
    ],
  },
  {
    name: 'Neutral',
    tokens: [
      '--color-neutral-0',
      '--color-neutral-50',
      '--color-neutral-100',
      '--color-neutral-200',
      '--color-neutral-300',
      '--color-neutral-400',
      '--color-neutral-500',
      '--color-neutral-600',
      '--color-neutral-700',
      '--color-neutral-800',
      '--color-neutral-900',
      '--color-neutral-950',
    ],
  },
  {
    name: 'Success',
    tokens: [
      '--color-success-50',
      '--color-success-100',
      '--color-success-200',
      '--color-success-300',
      '--color-success-400',
      '--color-success-500',
      '--color-success-600',
      '--color-success-700',
      '--color-success-800',
      '--color-success-900',
      '--color-success-950',
    ],
  },
  {
    name: 'Warning',
    tokens: [
      '--color-warning-50',
      '--color-warning-100',
      '--color-warning-200',
      '--color-warning-300',
      '--color-warning-400',
      '--color-warning-500',
      '--color-warning-600',
      '--color-warning-700',
      '--color-warning-800',
      '--color-warning-900',
      '--color-warning-950',
    ],
  },
  {
    name: 'Danger',
    tokens: [
      '--color-danger-50',
      '--color-danger-100',
      '--color-danger-200',
      '--color-danger-300',
      '--color-danger-400',
      '--color-danger-500',
      '--color-danger-600',
      '--color-danger-700',
      '--color-danger-800',
      '--color-danger-900',
      '--color-danger-950',
    ],
  },
]

/** Semantic colors (themes.css), grouped by what they are for. */
export const semanticSurfaces = ['--color-bg', '--color-surface', '--color-border', '--color-shade']
export const semanticText = ['--color-text', '--color-text-muted']
export const semanticNav = ['--color-nav-bg', '--color-nav-active-bg']
export const semanticFocus = '--color-focus-ring'
/** The noise map's own colors (the same in both themes: the map tiles are dark gray). */
export const semanticMap = [
  '--color-map-bg',
  '--color-noise-strong',
  '--color-noise-faint',
  '--color-map-edge',
  '--color-map-aircraft',
]

export interface ColorRole {
  name: string
  use: string
  /** Solid backgrounds (buttons, badges). */
  fill: string
  hover?: string
  /** Text and icons on the fill. */
  on: string
  /** The color as text on the page (links, outline / soft / ghost variants). */
  text: string
}

export const colorRoles: ColorRole[] = [
  {
    name: 'primary',
    use: 'Main actions, links, selection',
    fill: '--color-primary',
    hover: '--color-primary-hover',
    on: '--color-on-primary',
    text: '--color-primary-text',
  },
  {
    name: 'secondary',
    use: 'Supporting actions',
    fill: '--color-secondary',
    hover: '--color-secondary-hover',
    on: '--color-on-secondary',
    text: '--color-secondary-text',
  },
  {
    name: 'accent',
    use: 'Highlights, used sparingly',
    fill: '--color-accent',
    hover: '--color-accent-hover',
    on: '--color-on-accent',
    text: '--color-accent-text',
  },
  {
    name: 'success',
    use: 'Confirmation, positive status',
    fill: '--color-success',

    on: '--color-on-success',
    text: '--color-success-text',
  },
  {
    name: 'warning',
    use: 'Caution, pending states',
    fill: '--color-warning',

    on: '--color-on-warning',
    text: '--color-warning-text',
  },
  {
    name: 'danger',
    use: 'Errors, destructive actions',
    fill: '--color-danger',

    on: '--color-on-danger',
    text: '--color-danger-text',
  },
]

/** The type scale, largest first, with each step's role (TypeSpecimen renders it). */
export const typeScale = [
  { token: '--text-display', role: 'Hero headline', heading: true },
  { token: '--text-2xl', role: 'Page title (h1)', heading: true },
  { token: '--text-xl', role: 'Section title (h2)', heading: true },
  { token: '--text-lg', role: 'Subsection (h3), lead', heading: true },
  { token: '--text-md', role: 'Body', heading: false },
  { token: '--text-sm', role: 'Secondary, controls', heading: false },
  { token: '--text-xs', role: 'Caption, badge', heading: false },
]

export const fontWeights = [
  '--weight-regular',
  '--weight-medium',
  '--weight-bold',
  '--weight-heading',
]

export const spacingTokens = [
  '--space-1',
  '--space-2',
  '--space-3',
  '--space-4',
  '--space-6',
  '--space-8',
  '--space-12',
]

export const radiusTokens = ['--radius-sm', '--radius-md', '--radius-lg', '--radius-full']

export const shadowTokens = ['--shadow-sm', '--shadow-md', '--shadow-lg']

export const sizeTokens = [
  '--size-sidebar',
  '--size-content-narrow',
  '--size-panel',
  '--size-canvas-mobile',
]

/** Tokens without a visual swatch: shown as name + resolved value. */
export const referenceTokens = [
  { group: 'Font families', tokens: ['--font-sans', '--font-heading', '--font-mono'] },
  { group: 'Letter-spacing', tokens: ['--tracking-heading'] },
  { group: 'Tint strength (per theme)', tokens: ['--tint-strength'] },
  { group: 'Line heights', tokens: ['--leading-tight', '--leading-normal'] },
  { group: 'Z-index', tokens: ['--z-base', '--z-sticky', '--z-overlay', '--z-modal'] },
  { group: 'Breakpoints (reference only)', tokens: ['--bp-sm', '--bp-md', '--bp-lg'] },
  { group: 'Motion', tokens: ['--duration-fast', '--easing-standard'] },
  {
    group: 'Nuxt UI bridge (nuxt-ui.css)',
    tokens: [
      '--ui-primary',
      '--ui-secondary',
      '--ui-accent',
      '--ui-success',
      '--ui-warning',
      '--ui-error',
      '--ui-bg',
      '--ui-bg-muted',
      '--ui-bg-elevated',
      '--ui-bg-accented',
      '--ui-bg-inverted',
      '--ui-text',
      '--ui-text-highlighted',
      '--ui-text-toned',
      '--ui-text-muted',
      '--ui-text-dimmed',
      '--ui-text-inverted',
      '--ui-border',
      '--ui-border-muted',
      '--ui-border-accented',
      '--ui-border-inverted',
      '--ui-radius',
      '--spacing',
    ],
  },
]

export const themes = ['light', 'dark'] as const
