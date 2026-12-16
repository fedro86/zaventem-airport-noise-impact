/**
 * Font catalogue for the Setup tab: system stacks (no download) and self-hosted web fonts
 * (Fontsource variable packages, installed into the project when you save), curated pairings
 * with the reason they work, and live advice on the current choice.
 */

export type FontCategory = 'sans' | 'serif' | 'display' | 'mono'

export interface FontOption {
  id: string
  label: string
  category: FontCategory
  /** The CSS font-family value written to --font-*. */
  stack: string
  /** npm package with the font files (self-hosted); none for system stacks. */
  package?: string
  /** One line on character and best use. */
  note: string
}

const SANS_FALLBACK = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
const SERIF_FALLBACK = "ui-serif, Georgia, Cambria, 'Times New Roman', serif"
const MONO_FALLBACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

const web = (id: string, label: string, category: FontCategory, note: string): FontOption => ({
  id,
  label,
  category,
  stack: `'${label} Variable', ${
    category === 'mono' ? MONO_FALLBACK : category === 'sans' ? SANS_FALLBACK : SERIF_FALLBACK
  }`,
  package: `@fontsource-variable/${id}`,
  note,
})

export const FONTS: FontOption[] = [
  {
    id: 'system-sans',
    label: 'System sans',
    category: 'sans',
    stack: `system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`,
    note: 'The OS interface font: native feel, nothing to download.',
  },
  {
    id: 'system-serif',
    label: 'System serif',
    category: 'serif',
    stack: `ui-serif, 'Iowan Old Style', Charter, Georgia, Cambria, serif`,
    note: 'A readable serif already on the device.',
  },
  {
    id: 'system-mono',
    label: 'System mono',
    category: 'mono',
    stack: MONO_FALLBACK,
    note: 'The OS code font.',
  },
  web('inter', 'Inter', 'sans', 'Neutral, built for screens, very legible at small sizes.'),
  web('geist', 'Geist', 'sans', 'Crisp and modern; pairs with Geist Mono.'),
  web('dm-sans', 'DM Sans', 'sans', 'Low-contrast geometric sans, friendly and clean.'),
  web('manrope', 'Manrope', 'sans', 'Semi-condensed geometric, modern without being cold.'),
  web('figtree', 'Figtree', 'sans', 'Warm geometric, easy to read, approachable.'),
  web('plus-jakarta-sans', 'Plus Jakarta Sans', 'sans', 'Contemporary, slightly rounded.'),
  web('ibm-plex-sans', 'IBM Plex Sans', 'sans', 'Engineered, corporate, very legible.'),
  web('source-sans-3', 'Source Sans 3', 'sans', 'Humanist, calm, made for long UI text.'),
  web('space-grotesk', 'Space Grotesk', 'display', 'Quirky grotesk: headings with personality.'),
  web('source-serif-4', 'Source Serif 4', 'serif', 'Text serif, sibling of Source Sans 3.'),
  web('lora', 'Lora', 'serif', 'Calligraphic serif, warm, good for body and headings.'),
  web('literata', 'Literata', 'serif', 'Designed for long reading on screens.'),
  web('newsreader', 'Newsreader', 'serif', 'Editorial serif with optical sizes.'),
  web(
    'playfair-display',
    'Playfair Display',
    'display',
    'High-contrast serif: large headings only.',
  ),
  web('fraunces', 'Fraunces', 'display', 'Soft, characterful "wonky" serif for headings.'),
  web('jetbrains-mono', 'JetBrains Mono', 'mono', 'Tall x-height, clear for code.'),
  web('geist-mono', 'Geist Mono', 'mono', 'Matches Geist.'),
  web('fira-code', 'Fira Code', 'mono', 'Code font with ligatures.'),
  web('roboto-mono', 'Roboto Mono', 'mono', 'Plain, compact mono.'),
]

export interface Pairing {
  id: string
  label: string
  heading: string
  body: string
  mono: string
  /** Heading weight and letter-spacing that suit the heading face. */
  headingWeight: number
  headingTracking: string
  use: string
  why: string
}

export const PAIRINGS: Pairing[] = [
  {
    id: 'system',
    label: 'System',
    heading: 'system-sans',
    body: 'system-sans',
    mono: 'system-mono',
    headingWeight: 700,
    headingTracking: '-0.01em',
    use: 'Product UI, internal tools',
    why: 'No download and native everywhere. Hierarchy comes from size and weight.',
  },
  {
    id: 'inter',
    label: 'Inter',
    heading: 'inter',
    body: 'inter',
    mono: 'jetbrains-mono',
    headingWeight: 600,
    headingTracking: '-0.02em',
    use: 'Product UI, dashboards, SaaS',
    why: 'One family drawn for screens: safest choice. Tighten large headings a little.',
  },
  {
    id: 'geist',
    label: 'Geist + Geist Mono',
    heading: 'geist',
    body: 'geist',
    mono: 'geist-mono',
    headingWeight: 600,
    headingTracking: '-0.02em',
    use: 'Developer tools, technical products',
    why: 'Superfamily: the mono is drawn to match the sans, so code sits naturally in text.',
  },
  {
    id: 'source',
    label: 'Source Serif + Source Sans',
    heading: 'source-serif-4',
    body: 'source-sans-3',
    mono: 'system-mono',
    headingWeight: 600,
    headingTracking: '0em',
    use: 'Documentation, content-rich apps',
    why: 'Same designer, shared proportions: serif and sans contrast without clashing. Two web fonts, so code uses the system mono.',
  },
  {
    id: 'reading',
    label: 'DM Sans + Literata',
    heading: 'dm-sans',
    body: 'literata',
    mono: 'system-mono',
    headingWeight: 700,
    headingTracking: '-0.01em',
    use: 'Blogs, long-form reading',
    why: 'Serif body for long reading, clean sans headings for structure.',
  },
  {
    id: 'editorial',
    label: 'Playfair Display + Source Sans',
    heading: 'playfair-display',
    body: 'source-sans-3',
    mono: 'system-mono',
    headingWeight: 700,
    headingTracking: '0em',
    use: 'Editorial, marketing, portfolios',
    why: 'Classic contrast: a dramatic serif for headings over a calm sans for text.',
  },
  {
    id: 'friendly',
    label: 'Fraunces + Inter',
    heading: 'fraunces',
    body: 'inter',
    mono: 'system-mono',
    headingWeight: 600,
    headingTracking: '-0.01em',
    use: 'Consumer apps, landing pages',
    why: 'Soft, characterful serif headings; Inter keeps the interface neutral.',
  },
  {
    id: 'tech',
    label: 'Space Grotesk + Inter',
    heading: 'space-grotesk',
    body: 'inter',
    mono: 'system-mono',
    headingWeight: 600,
    headingTracking: '-0.02em',
    use: 'Startups, tech marketing',
    why: 'A grotesk with personality on top, a quiet workhorse underneath.',
  },
]

export const fontById = (id: string) => FONTS.find((f) => f.id === id)

/** The catalogue font whose stack is `stack`, if any (custom stacks return undefined). */
export const fontByStack = (stack: string) =>
  FONTS.find((f) => normalize(f.stack) === normalize(stack))

const normalize = (stack: string) => stack.replace(/["']/g, "'").replace(/\s+/g, ' ').trim()

/** Packages of the web fonts among these stacks, without duplicates. */
export function packagesFor(stacks: string[]): string[] {
  return [...new Set(stacks.map((s) => fontByStack(s)?.package).filter((p): p is string => !!p))]
}

/** First family of a stack, for display ("'Inter Variable', system-ui" -> "Inter Variable"). */
export const familyName = (stack: string) =>
  stack
    .split(',')[0]!
    .trim()
    .replace(/^['"]|['"]$/g, '')

// ── Advice ─────────────────────────────────────────────────────────────────

export interface TypeChoices {
  fontHeading: string
  fontSans: string
  fontMono: string
  headingWeight: number
  headingTracking: string
  baseSize: number
  scaleRatio: number
  leading: number
}

export interface Advice {
  level: 'tip' | 'warn'
  text: string
}

/** Typographic rules of thumb applied to the current choice. */
export function typographyAdvice(c: TypeChoices): Advice[] {
  const out: Advice[] = []
  const heading = fontByStack(c.fontHeading)
  const body = fontByStack(c.fontSans)
  const tracking = parseFloat(c.headingTracking) || 0

  if (body?.category === 'display') {
    out.push({
      level: 'warn',
      text: `${body.label} is a display face: it shines large and tires the eye in paragraphs. Use a text face for body.`,
    })
  }
  if (body?.category === 'mono') {
    out.push({ level: 'warn', text: 'A monospace body is hard to read beyond short snippets.' })
  }
  if (heading && body && heading.id !== body.id) {
    const same = heading.category === body.category
    const systemPair = heading.id.startsWith('system') && body.id.startsWith('system')
    if (same && !systemPair) {
      out.push({
        level: 'warn',
        text: `${heading.label} and ${body.label} are both ${heading.category}: two similar-but-different families look like a mistake. Use one for both, or contrast a serif with a sans.`,
      })
    } else if (!same) {
      out.push({
        level: 'tip',
        text: 'Contrast pairing: different classes for headings and text. Keep it to these two families.',
      })
    }
  }
  if (heading && body && heading.id === body.id) {
    out.push({
      level: c.headingWeight < 600 ? 'warn' : 'tip',
      text:
        c.headingWeight < 600
          ? 'One family for everything: headings need weight 600+ to stand out from text.'
          : 'One family for everything: hierarchy comes from size and weight. Simple and safe.',
    })
  }
  const downloads = packagesFor([c.fontHeading, c.fontSans, c.fontMono]).length
  if (downloads > 2) {
    out.push({
      level: 'warn',
      text: `${downloads} web fonts to download: each one costs load time. Two is usually enough (the code font can be the system mono).`,
    })
  }
  if (c.baseSize < 16) {
    out.push({
      level: 'warn',
      text: 'Body text under 16px is hard to read on screens: keep 15px for dense data views only.',
    })
  }
  if (c.scaleRatio >= 1.333) {
    out.push({
      level: 'tip',
      text: 'A large scale gives dramatic headings: right for editorial and marketing; dense product UIs read better at 1.2–1.25.',
    })
  } else if (c.scaleRatio <= 1.125) {
    out.push({
      level: 'tip',
      text: 'A small scale keeps sizes close: rely on weight and spacing for hierarchy.',
    })
  }
  if (body?.category === 'serif' && c.leading < 1.5) {
    out.push({ level: 'tip', text: 'Serif body text breathes better with line height 1.5–1.7.' })
  }
  if (c.leading > 1.7) {
    out.push({
      level: 'tip',
      text: 'Very airy line height: fine for long reading, loose in forms and tables.',
    })
  }
  if (heading?.category === 'display' && heading.label.startsWith('Playfair') && tracking < 0) {
    out.push({
      level: 'warn',
      text: 'High-contrast serifs get cramped with negative letter-spacing: keep 0.',
    })
  }
  if ((heading?.category === 'sans' || heading?.category === 'display') && tracking === 0) {
    out.push({
      level: 'tip',
      text: 'Large sans headings look better slightly tighter (-0.01em to -0.02em).',
    })
  }
  return out
}

export const HEADING_WEIGHTS = [
  { label: 'Medium (500)', value: 500 },
  { label: 'Semibold (600)', value: 600 },
  { label: 'Bold (700)', value: 700 },
  { label: 'Extra bold (800)', value: 800 },
]

export const TRACKINGS = [
  { label: 'Normal (0)', value: '0em' },
  { label: 'Slightly tight (-0.01em)', value: '-0.01em' },
  { label: 'Tight (-0.02em)', value: '-0.02em' },
  { label: 'Very tight (-0.03em)', value: '-0.03em' },
]

export const LEADINGS = [
  { label: 'Compact (1.4)', value: 1.4 },
  { label: 'Normal (1.5)', value: 1.5 },
  { label: 'Relaxed (1.6)', value: 1.6 },
  { label: 'Loose (1.75)', value: 1.75 },
]
