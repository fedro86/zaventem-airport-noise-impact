/**
 * Guard: the /design-system board must show every token, component, pattern, layout and view
 * (AGENTS.md > Keep the board in sync). Each failure message says exactly what to add where.
 * Tip: `npm run new -- <component|pattern|layout|view> <Name>` scaffolds a file already wired in.
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildRoutes } from '@/router'
import { shellViews, viewPreviews } from '@/design-system/mocks/views'
import { productColors } from '@/design-system/parts/productColors'
import { ROOT, leafPaths, read, sfcNames } from '@/__tests__/helpers'

const LAYER_TABS = [
  { layer: 'components', tab: 'ComponentsTab.vue', mocks: 'src/design-system/mocks/components.ts' },
  { layer: 'patterns', tab: 'PatternsTab.vue', mocks: 'src/design-system/mocks/patterns.ts' },
  { layer: 'layouts', tab: 'LayoutsTab.vue', mocks: '(visible slot placeholders)' },
]

describe.each(LAYER_TABS)('board: $layer', ({ layer, tab, mocks }) => {
  const tabSource = read(`src/design-system/tabs/${tab}`)

  const names = sfcNames(`src/${layer}`)
  // components/ starts empty: Nuxt UI covers the basics (checked in "board: Nuxt UI components").
  if (!names.length) it(`has no files in src/${layer} yet`, () => expect(names).toEqual([]))

  it.each(names)('%s is showcased in the board', (name) => {
    const cases = `src/design-system/cases/${layer}/${name}.ts`
    const inCases =
      layer !== 'layouts' &&
      existsSync(join(ROOT, cases)) &&
      read(cases).includes(`@/${layer}/${name}.vue`)
    const inTab = tabSource.includes(`@/${layer}/${name}.vue`) && tabSource.includes(`<${name}`)
    expect(
      inCases || inTab,
      `src/${layer}/${name}.vue is not shown in the board. ` +
        (layer === 'layouts'
          ? `Import it in src/design-system/tabs/${tab} and render it with ${mocks}.`
          : `Add ${cases} (defineCases: one case per variant and state, see ` +
            `src/design-system/cases.ts), or a hand-written section in src/design-system/tabs/${tab}.`),
    ).toBe(true)
  })
})

describe('board: Nuxt UI components', () => {
  const tab = read('src/design-system/tabs/ComponentsTab.vue')
  const appFiles = (dir: string): string[] =>
    readdirSync(join(ROOT, dir)).flatMap((entry) => {
      const path = `${dir}/${entry}`
      if (statSync(join(ROOT, path)).isDirectory()) return appFiles(path)
      return entry.endsWith('.vue') ? [path] : []
    })
  const used = new Map<string, string>()
  // Layouts are shown whole in the Layouts tab, Nuxt UI skeleton included.
  for (const dir of ['src/components', 'src/patterns', 'src/views']) {
    for (const file of appFiles(dir)) {
      for (const [, tag] of read(file).matchAll(/<(U[A-Z]\w*)/g)) {
        if (!used.has(tag!)) used.set(tag!, file)
      }
    }
  }

  it('finds Nuxt UI components in the app', () => {
    expect(used.size).toBeGreaterThan(0)
  })

  it.each([...used])('%s is shown in the Components tab', (tag, file) => {
    expect(
      tab.includes(`<${tag}`),
      `<${tag}> is used in ${file} but not shown in src/design-system/tabs/ComponentsTab.vue. ` +
        'Add a section with the colors, variants and states the app uses (mocks in ' +
        'src/design-system/mocks/components.ts).',
    ).toBe(true)
  })
})

describe('board: foundations', () => {
  const mocks = read('src/design-system/mocks/foundations.ts')
  const declared = readdirSync(join(ROOT, 'src/foundations'))
    .filter((file) => file.endsWith('.css'))
    .flatMap((file) =>
      [...read(`src/foundations/${file}`).matchAll(/^\s*(--[\w-]+)\s*:/gm)].map(([, token]) => ({
        token: token!,
        file,
      })),
    )
  // The product's own colors in themes.css show in the Semantic colors' "Product" row on their own.
  const listedOnTheirOwn = new Set(productColors(read('src/foundations/themes.css')))
  const unique = [...new Map(declared.map((d) => [d.token, d])).values()].filter(
    ({ token }) => !listedOnTheirOwn.has(token),
  )

  it('finds tokens to check', () => {
    expect(unique.length).toBeGreaterThan(0)
  })

  it.each(unique)('$token is shown in the Foundations tab', ({ token, file }) => {
    expect(
      mocks.includes(`'${token}'`),
      `${token} (src/foundations/${file}) is missing from src/design-system/mocks/foundations.ts. ` +
        'Add it to the matching list so src/design-system/tabs/FoundationsTab.vue shows it.',
    ).toBe(true)
  })
})

describe('board: views', () => {
  const previewPaths = viewPreviews.map((view) => view.path)
  const registered = new Set([...viewPreviews, ...shellViews].map((view) => view.name))

  it.each(leafPaths(buildRoutes(false)))('route %s has a preview', (path) => {
    expect(
      previewPaths,
      `Route ${path} has no preview. Add an entry to viewPreviews in src/design-system/mocks/views.ts.`,
    ).toContain(path)
  })

  it.each(sfcNames('src/views'))('%s is listed in the Views tab', (name) => {
    expect(
      registered.has(name),
      `src/views/${name}.vue is not listed in src/design-system/mocks/views.ts ` +
        '(viewPreviews for routed screens, shellViews for parent views).',
    ).toBe(true)
  })
})
