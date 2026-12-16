#!/usr/bin/env node
/**
 * Scaffold a new UI unit already wired into the design-system board.
 *
 *   npm run new -- component StatCard     src/components/StatCard.vue  + mocks + ComponentsTab
 *   npm run new -- pattern   UserCard     src/patterns/UserCard.vue    + mocks + PatternsTab
 *   npm run new -- layout    SplitLayout  src/layouts/SplitLayout.vue  + LayoutsTab
 *   npm run new -- view      ReportsView  src/views/ReportsView.vue    + route + nav + ViewsTab
 *   npm run new -- domain    runwayHint   src/domain/runwayHint.ts     + property test
 *   npm run new -- service   weatherApi   src/services/weatherApi.ts   + test on a stubbed fetch
 *
 * It inserts code above the `@scaffold:*` markers in the board tabs, src/router.ts and
 * src/views/ShellView.vue: keep those markers. The result passes `npm run check`; then replace
 * the placeholder props/variants with the real ones and update the board section accordingly.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const KINDS = ['component', 'pattern', 'layout', 'view', 'domain', 'service']
/** Kinds named in camelCase, like the module they create. */
const CAMEL_KINDS = { domain: 'runwayHint, noiseWeight', service: 'weatherApi, flightsApi' }

// Some package managers forward the `--` separator to the script: ignore it.
const [kind, name] = process.argv.slice(2).filter((arg) => arg !== '--')

function fail(message) {
  console.error(
    `\n✖ ${message}\n\nUsage: npm run new -- <${KINDS.join('|')}> <PascalCaseName>` +
      `\n       npm run new -- <domain|service> <camelCaseName>\n`,
  )
  process.exit(1)
}

if (!KINDS.includes(kind)) fail(`Unknown kind "${kind ?? ''}".`)
if (name && /^U[A-Z]/.test(name)) {
  fail(
    `"${name}" looks like a Nuxt UI component (U*): use <${name}> directly, or pick another name.`,
  )
}
if (kind in CAMEL_KINDS) {
  if (!name || !/^[a-z][a-z0-9]*(?:[A-Z][a-z0-9]*)*$/.test(name)) {
    fail(`"${name ?? ''}" must be camelCase (e.g. ${CAMEL_KINDS[kind]}).`)
  }
} else if (!name || !/^[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]*)+$/.test(name)) {
  fail(`"${name ?? ''}" must be PascalCase with at least two words (e.g. StatCard, UserCard).`)
}
if (kind === 'view' && !name.endsWith('View'))
  fail('View names must end with "View" (e.g. ReportsView).')
if (kind === 'layout' && !name.endsWith('Layout')) fail('Layout names must end with "Layout".')

const kebab = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
const camel = name[0].toLowerCase() + name.slice(1)

// All changes are staged in memory and written only once every step has succeeded, so a
// failure (missing marker, existing file, route clash) leaves the repository untouched.
const pending = new Map()

const current = (path) => pending.get(path) ?? readFileSync(join(ROOT, path), 'utf8')
const stage = (path, content) => pending.set(path, content)

function create(path, content) {
  if (existsSync(join(ROOT, path)) || pending.has(path)) fail(`${path} already exists.`)
  stage(path, content)
}

/** Insert `text` on the line(s) right above the line that contains `marker`. */
function insertAbove(path, marker, text) {
  const lines = current(path).split('\n')
  const index = lines.findIndex((line) => line.includes(marker))
  if (index === -1) fail(`Marker "${marker}" not found in ${path}. Restore it, then retry.`)
  const indent = lines[index].match(/^\s*/)[0]
  const block = text
    .replace(/\n$/, '')
    .split('\n')
    .map((line) => (line ? indent + line : line))
  lines.splice(index, 0, ...block)
  stage(path, lines.join('\n'))
}

/** Insert an import after the last top-level import of a TS module. */
function addImport(path, statement) {
  const lines = current(path).split('\n')
  let last = -1
  lines.forEach((line, i) => {
    if (/^import .* from /.test(line)) last = i
  })
  if (last === -1) {
    const endOfHeader = lines.findIndex((line) => line.startsWith(' */'))
    last = endOfHeader
  }
  lines.splice(last + 1, 0, statement)
  stage(path, lines.join('\n'))
}

function append(path, text) {
  stage(path, `${current(path).replace(/\n*$/, '\n')}\n${text}`)
}

const scaffolders = {
  component() {
    create(
      `src/components/${name}.vue`,
      `<script setup lang="ts">
/**
 * COMPONENT (layer 2) — pure: props + emit only. Only for what Nuxt UI does not already offer:
 * look it up first with the nuxt-ui MCP server. Showcased in src/design-system/tabs/ComponentsTab.vue.
 * TODO: replace the placeholder variants with the real ones (and update the mocks + board).
 */
export type ${name}Variant = 'default' | 'subtle'

withDefaults(defineProps<{ variant?: ${name}Variant; disabled?: boolean }>(), {
  variant: 'default',
  disabled: false,
})
</script>

<template>
  <div class="${kebab}" :class="[\`${kebab}--\${variant}\`, { '${kebab}--disabled': disabled }]">
    <slot />
  </div>
</template>

<style scoped>
.${kebab} {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
}
.${kebab}--subtle {
  background: var(--color-surface);
}
.${kebab}--disabled {
  opacity: 0.5;
}
</style>
`,
    )
    addImport(
      'src/design-system/mocks/components.ts',
      `import type { ${name}Variant } from '@/components/${name}.vue'`,
    )
    append(
      'src/design-system/mocks/components.ts',
      `export const ${camel}Variants: ${name}Variant[] = ['default', 'subtle']\n`,
    )
    const tab = 'src/design-system/tabs/ComponentsTab.vue'
    insertAbove(
      tab,
      '@scaffold:imports',
      `import ${name} from '@/components/${name}.vue'\nimport { ${camel}Variants } from '../mocks/components'`,
    )
    insertAbove(
      tab,
      '@scaffold:sections',
      `<section class="ds-section">
  <h2>${name}</h2>
  <p class="ds-muted">TODO: describe ${name}. Show every variant and state.</p>
  <div class="ds-row">
    <${name} v-for="variant in ${camel}Variants" :key="variant" :variant="variant">
      {{ variant }}
    </${name}>
    <${name} disabled>disabled</${name}>
  </div>
</section>
`,
    )
  },

  pattern() {
    create(
      `src/patterns/${name}.vue`,
      `<script setup lang="ts">
/**
 * PATTERN (layer 3) — composes Nuxt UI (and our) components; props + emit only.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 * TODO: replace the placeholder props/events with the real ones (and update the mocks + board).
 */
withDefaults(defineProps<{ title: string; actionLabel?: string }>(), { actionLabel: undefined })

const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <section class="${kebab}">
    <h3 class="${kebab}__title">{{ title }}</h3>
    <slot />
    <UButton v-if="actionLabel" color="neutral" variant="outline" size="sm" @click="emit('action')">
      {{ actionLabel }}
    </UButton>
  </section>
</template>

<style scoped>
.${kebab} {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}
.${kebab}__title {
  margin: 0;
  font-size: var(--text-lg);
}
</style>
`,
    )
    append(
      'src/design-system/mocks/patterns.ts',
      `export const mock${name} = { title: 'Example ${name}', actionLabel: 'Do something' }\n`,
    )
    const tab = 'src/design-system/tabs/PatternsTab.vue'
    insertAbove(
      tab,
      '@scaffold:imports',
      `import ${name} from '@/patterns/${name}.vue'\nimport { mock${name} } from '../mocks/patterns'`,
    )
    insertAbove(
      tab,
      '@scaffold:sections',
      `<section class="ds-section">
  <h2>${name}</h2>
  <p class="ds-muted">TODO: describe ${name}. Emits <code>action</code>.</p>
  <div class="ds-grid">
    <${name} :title="mock${name}.title" />
    <${name}
      :title="mock${name}.title"
      :action-label="mock${name}.actionLabel"
      @action="log.unshift('${name} action()')"
    />
  </div>
</section>
`,
    )
  },

  layout() {
    create(
      `src/layouts/${name}.vue`,
      `<script setup lang="ts">
/**
 * LAYOUT (layer 4) — spatial skeleton built with slots only. No business data.
 * Slots: default (main), aside.
 * Showcased in src/design-system/tabs/LayoutsTab.vue.
 */
defineSlots<{
  default?: () => unknown
  aside?: () => unknown
}>()
</script>

<template>
  <div class="${kebab}">
    <main class="${kebab}__main"><slot /></main>
    <aside v-if="$slots.aside" class="${kebab}__aside"><slot name="aside" /></aside>
  </div>
</template>

<style scoped>
.${kebab} {
  display: grid;
  grid-template-columns: 1fr var(--size-sidebar);
  gap: var(--space-6);
  min-height: 100%;
  padding: var(--space-6);
}
.${kebab}__main {
  min-width: 0;
}
/* --bp-md */
@media (max-width: 768px) {
  .${kebab} {
    grid-template-columns: 1fr;
  }
}
</style>
`,
    )
    const tab = 'src/design-system/tabs/LayoutsTab.vue'
    insertAbove(tab, '@scaffold:imports', `import ${name} from '@/layouts/${name}.vue'`)
    insertAbove(
      tab,
      '@scaffold:sections',
      `<section class="ds-section">
  <h2>${name}</h2>
  <p class="ds-muted">Slots: default, aside. Drag the frame corner to resize.</p>
  <div class="ds-frame">
    <${name}>
      <div class="ds-placeholder tall">#default (main)</div>
      <template #aside><div class="ds-placeholder tall">#aside</div></template>
    </${name}>
  </div>
</section>
`,
    )
  },

  view() {
    const base = name.slice(0, -'View'.length)
    const slug = base.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
    const title = base.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    // Reserved paths and any route path/name already in src/router.ts would shadow or clash.
    const RESERVED = ['design-system']
    const router = current('src/router.ts')
    if (RESERVED.includes(slug) || new RegExp(`(path|name): '/?${slug}'`).test(router)) {
      fail(`A route "/${slug}" (or a route named "${slug}") already exists or is reserved.`)
    }
    create(
      `src/views/${name}.vue`,
      `<script setup lang="ts">
/**
 * VIEW (layer 5) — child of ShellView; the only layer that wires stores, services and composables.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
</script>

<template>
  <section>
    <UEmpty title="Nothing here yet" description="TODO: build the ${title} screen." />
  </section>
</template>
`,
    )
    insertAbove(
      'src/router.ts',
      '@scaffold:routes',
      `{ path: '${slug}', name: '${slug}', component: () => import('@/views/${name}.vue') },`,
    )
    insertAbove(
      'src/views/ShellView.vue',
      '@scaffold:nav',
      `{ id: '${slug}', label: '${title}', icon: 'i-lucide-file' },`,
    )
    insertAbove(
      'src/design-system/mocks/views.ts',
      '@scaffold:views',
      `{
  name: '${name}',
  path: '/${slug}',
  description: 'TODO: which layouts, patterns and data sources this view wires together.',
},`,
    )
  },
}

scaffolders.domain = () => {
  // @fast-check/vitest waits in knip.json's ignoreDependencies until a property test uses it.
  if (existsSync(join(ROOT, 'knip.json'))) {
    const knip = JSON.parse(current('knip.json'))
    const waiting = '@fast-check/vitest'
    if (knip.ignoreDependencies?.includes(waiting)) {
      knip.ignoreDependencies = knip.ignoreDependencies.filter((dep) => dep !== waiting)
      if (!knip.ignoreDependencies.length) delete knip.ignoreDependencies
      stage('knip.json', `${JSON.stringify(knip, null, 2)}\n`)
    }
  }
  create(
    `src/domain/${name}.ts`,
    `/**
 * DOMAIN — a pure rule of the product: no Vue, no I/O, no globals, no clock (AGENTS.md >
 * Supporting folders). Every layer may import it. Its rules are tested for all inputs in
 * ${name}.test.ts.
 * TODO: replace the placeholder with the real rule, and its tests with the rule's properties.
 */

/** Placeholder rule: \`value\` kept within [min, max]. */
export function ${name}(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
`,
  )
  create(
    `src/domain/${name}.test.ts`,
    `/**
 * Tests for ${name} (AGENTS.md > Tests): one property per rule the product states in words,
 * checked by fast-check over the whole range, then the named edges (thresholds, bounds) as
 * plain examples. Hand-picked samples miss a rule that breaks in between.
 *
 * Draw physical quantities as integers in their real range (fc.integer): fc.double favours
 * extreme values and can miss a break in the middle. For "grows with" / "falls with", draw two
 * values independently and sort them.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { ${name} } from '@/domain/${name}'

/** Two ordered values in a real range: [low, high]. */
const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

describe('${name}', () => {
  test.prop([fc.integer({ min: -1000, max: 1000 }), ordered(-100, 100)])(
    'stays within [min, max]',
    (value, [min, max]) => {
      const result = ${name}(value, min, max)
      expect(result).toBeGreaterThanOrEqual(min)
      expect(result).toBeLessThanOrEqual(max)
    },
  )

  test.prop([ordered(-1000, 1000), ordered(-100, 100)])(
    'never decreases when the value grows',
    ([low, high], [min, max]) => {
      expect(${name}(high, min, max)).toBeGreaterThanOrEqual(${name}(low, min, max))
    },
  )

  it('keeps the bounds themselves', () => {
    expect(${name}(0, 0, 10)).toBe(0)
    expect(${name}(10, 0, 10)).toBe(10)
  })
})
`,
  )
}

scaffolders.service = () => {
  const pascal = name[0].toUpperCase() + name.slice(1)
  create(
    `src/services/${name}.ts`,
    `/**
 * SERVICE — client for TODO (which API, link to its docs). Imported only by views.
 * Talks HTTP through fetchJson (timeout, cancellation, errors by kind) and turns each answer into
 * the app's own types with a parser, so views and domain/ never see the raw payload
 * (AGENTS.md > Supporting folders). Tested in ${name}.test.ts on a stubbed fetch.
 * TODO: replace the placeholder endpoint, type and parser with the real ones.
 */
import { fetchJson } from '@/services/http'

const BASE_URL = 'https://api.example.org'

/** The app's own type for one item of this API. */
export interface ${pascal}Item {
  id: string
  name: string
}

/** Checks one item's shape; throws on anything unexpected (fetchJson reports it as \`invalid\`). */
function parseItem(data: unknown): ${pascal}Item {
  if (typeof data !== 'object' || data === null) throw new Error('an item is not an object')
  const { id, name } = data as Record<string, unknown>
  if (typeof id !== 'string' || typeof name !== 'string')
    throw new Error('an item needs a string id and name')
  return { id, name }
}

export function parseItems(data: unknown): ${pascal}Item[] {
  if (!Array.isArray(data)) throw new Error('expected a list of items')
  return data.map(parseItem)
}

/** Pass the view's \`signal\` so a newer request (or leaving the screen) cancels this one. */
export function fetchItems(options: { signal?: AbortSignal } = {}): Promise<${pascal}Item[]> {
  return fetchJson(\`\${BASE_URL}/items\`, parseItems, options)
}
`,
  )
  create(
    `src/services/${name}.test.ts`,
    `/**
 * Tests for ${name} on a stubbed fetch: tests never reach the network (AGENTS.md > Tests).
 * One test per answer the view must handle: the payload, a wrong shape, a server error.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchItems } from '@/services/${name}'

const answer = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('${name}', () => {
  it("returns the items in the app's own type", async () => {
    answer([{ id: '1', name: 'One', ignored: true }])
    await expect(fetchItems()).resolves.toEqual([{ id: '1', name: 'One' }])
  })

  it('rejects a payload of the wrong shape as invalid', async () => {
    answer([{ id: 1 }])
    await expect(fetchItems()).rejects.toMatchObject({ kind: 'invalid' })
  })

  it('reports a server error with its status', async () => {
    answer({}, 503)
    await expect(fetchItems()).rejects.toMatchObject({ kind: 'http', status: 503 })
  })
})
`,
  )
}

scaffolders[kind]()

const touched = [...pending.keys()]
for (const [path, content] of pending) {
  mkdirSync(dirname(join(ROOT, path)), { recursive: true })
  writeFileSync(join(ROOT, path), content)
}

try {
  execFileSync('npx', ['prettier', '--write', '--log-level', 'warn', ...touched], {
    cwd: ROOT,
    stdio: 'inherit',
  })
} catch {
  console.warn('Prettier failed; run `npm run format` before committing.')
}

console.log(
  `\n✔ Scaffolded ${kind} ${name}. Touched:\n${touched.map((p) => `  - ${p}`).join('\n')}`,
)
console.log('\nNext: replace the TODO placeholders, then run `npm run check`.\n')
