/**
 * Architectural boundaries for almost-a-cms.
 *
 *   views ──▶ layouts ──▶ patterns ──▶ components ──▶ foundations
 *
 * Each layer may import only from layers to its right (lower in the hierarchy).
 * components / patterns / layouts are pure: props + emit, no stores, no services.
 * domain/ holds the product's pure rules (types, math, lookups): every layer may import it, and
 * it imports nothing of the app and no UI framework.
 * src/design-system/ is a dev-only viewer: it may import the layers, but production code
 * must never import it (the single exception is the dev-only lazy route in src/router.ts).
 *
 * Canonical rules: AGENTS.md. Run with `npm run lint:boundaries`.
 */

const SRC = '^src/'
const LAYER = {
  foundations: `${SRC}foundations/`,
  components: `${SRC}components/`,
  patterns: `${SRC}patterns/`,
  layouts: `${SRC}layouts/`,
  views: `${SRC}views/`,
  designSystem: `${SRC}design-system/`,
  composables: `${SRC}composables/`,
  stores: `${SRC}stores/`,
  services: `${SRC}services/`,
  domain: `${SRC}domain/`,
}
const TEST_FILES = '\\.(test|spec)\\.ts$'

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // ── 1. Unidirectional layer dependencies ────────────────────────────────
    {
      name: 'layer-foundations-is-leaf',
      severity: 'error',
      comment:
        'foundations/ (layer 1) holds tokens only and must not import any other src/ module ' +
        '(no components, patterns, layouts, views, ...).',
      from: { path: LAYER.foundations },
      to: { path: SRC, pathNot: LAYER.foundations },
    },
    {
      name: 'layer-components-upward',
      severity: 'error',
      comment:
        'components/ (layer 2) may import only foundations/ and other components. ' +
        'It must never import patterns/, layouts/, views/ or design-system/.',
      from: { path: LAYER.components },
      to: { path: [LAYER.patterns, LAYER.layouts, LAYER.views, LAYER.designSystem] },
    },
    {
      name: 'layer-patterns-upward',
      severity: 'error',
      comment:
        'patterns/ (layer 3) may import only components/ and foundations/. ' +
        'It must never import layouts/, views/ or design-system/.',
      from: { path: LAYER.patterns },
      to: { path: [LAYER.layouts, LAYER.views, LAYER.designSystem] },
    },
    {
      name: 'layer-layouts-upward',
      severity: 'error',
      comment:
        'layouts/ (layer 4) may import only patterns/, components/ and foundations/. ' +
        'It must never import views/ or design-system/.',
      from: { path: LAYER.layouts },
      to: { path: [LAYER.views, LAYER.designSystem] },
    },

    // ── 2. Purity: no state, no API in components / patterns / layouts ──────
    {
      name: 'purity-no-stores-or-services',
      severity: 'error',
      comment:
        'components/, patterns/ and layouts/ must be pure (props + emit). ' +
        'They must not import stores/ or services/. Wire data in views/ instead.',
      from: { path: [LAYER.components, LAYER.patterns, LAYER.layouts] },
      to: { path: [LAYER.stores, LAYER.services] },
    },
    {
      name: 'purity-no-transitive-stores-or-services',
      severity: 'error',
      comment:
        'components/, patterns/ and layouts/ must not reach stores/ or services/ indirectly ' +
        '(e.g. through a composable).',
      from: { path: [LAYER.components, LAYER.patterns, LAYER.layouts] },
      to: { path: [LAYER.stores, LAYER.services], reachable: true },
    },
    {
      name: 'purity-no-router-or-pinia',
      severity: 'error',
      comment:
        'components/, patterns/ and layouts/ must not import vue-router or pinia (no useRoute, ' +
        'useRouter, defineStore, storeToRefs...). Take the data as props and emit events; let the ' +
        'view read the router or the store and pass values down.',
      from: { path: [LAYER.components, LAYER.patterns, LAYER.layouts] },
      to: { path: '(^|/)node_modules/(vue-router|pinia)/' },
    },
    {
      name: 'stores-only-from-views',
      severity: 'error',
      comment: 'stores/ may be imported only by views/ (and by other stores).',
      from: { path: SRC, pathNot: [LAYER.views, LAYER.stores, TEST_FILES] },
      to: { path: LAYER.stores },
    },
    {
      name: 'services-only-from-views',
      severity: 'error',
      comment: 'services/ may be imported only by views/ (and by other services).',
      from: { path: SRC, pathNot: [LAYER.views, LAYER.services, TEST_FILES] },
      to: { path: LAYER.services },
    },
    {
      name: 'composables-no-ui-layers',
      severity: 'error',
      comment:
        'composables/ hold reusable reactive logic and must not import UI layers or the board.',
      from: { path: LAYER.composables },
      to: {
        path: [LAYER.components, LAYER.patterns, LAYER.layouts, LAYER.views, LAYER.designSystem],
      },
    },
    {
      name: 'data-layer-no-ui',
      severity: 'error',
      comment: 'stores/ and services/ must not import UI layers, composables or the board.',
      from: { path: [LAYER.stores, LAYER.services] },
      to: {
        path: [
          LAYER.components,
          LAYER.patterns,
          LAYER.layouts,
          LAYER.views,
          LAYER.designSystem,
          LAYER.composables,
        ],
      },
    },

    {
      name: 'domain-is-pure',
      severity: 'error',
      comment:
        'domain/ holds pure rules (AGENTS.md > Supporting folders): it may import only other ' +
        'domain/ modules. Move the I/O to services/ and the UI to the layers, and pass values in.',
      from: { path: LAYER.domain, pathNot: TEST_FILES },
      to: { path: SRC, pathNot: LAYER.domain },
    },
    {
      name: 'domain-no-frameworks',
      severity: 'error',
      comment:
        'domain/ is plain TypeScript (AGENTS.md > Supporting folders): no Vue, router, Pinia or ' +
        'Nuxt UI. Keep reactivity in composables/ and views/.',
      from: { path: LAYER.domain, pathNot: TEST_FILES },
      to: { path: '(^|/)node_modules/(vue|@vue/[^/]+|vue-router|pinia|@nuxt/ui|reka-ui)/' },
    },

    // ── 3. The /design-system board is dev-only ─────────────────────────────
    {
      name: 'design-system-is-dev-only',
      severity: 'error',
      comment:
        'Production code must never import src/design-system/. The only allowed reference is ' +
        'the dev-only lazy route in src/router.ts (guarded by import.meta.env.DEV).',
      from: { path: SRC, pathNot: [LAYER.designSystem, `${SRC}router\\.ts$`, TEST_FILES] },
      to: { path: LAYER.designSystem },
    },
    {
      name: 'design-system-uses-mocks-not-data',
      severity: 'error',
      comment:
        'The board renders layers with static mocks from src/design-system/mocks/. ' +
        'It must not import stores/ or services/ directly.',
      from: { path: LAYER.designSystem },
      to: { path: [LAYER.stores, LAYER.services] },
    },

    // ── 4. General hygiene ──────────────────────────────────────────────────
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular dependencies make layers impossible to reason about.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment: 'Imports must resolve (catches broken @/ aliases and typos).',
      from: {},
      to: { couldNotResolve: true },
    },
  ],

  options: {
    doNotFollow: { path: 'node_modules' },
    // Anchored to the repo root: an unanchored 'dist/' would also hide node_modules/*/dist/*,
    // i.e. every npm import, so rules about packages (vue-router, pinia) could never fire.
    exclude: { path: '^(dist|coverage)/' },
    // Also count `import type` edges: a type-only upward import is still an upward dependency.
    tsPreCompilationDeps: true,
    // Resolve the `@/` alias via tsconfig paths.
    tsConfig: { fileName: 'tsconfig.app.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
      // Scan TypeScript and Vue single-file components.
      extensions: ['.ts', '.vue', '.js', '.mjs', '.json'],
    },
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
}
