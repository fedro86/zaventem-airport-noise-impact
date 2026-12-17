# AGENTS.md — almost-a-cms

> The only agent rules file (Claude Code, Cursor, Codex read it). No `CLAUDE.md`: Claude Code
> would read that instead, and a guard test refuses one. Personal notes go in `~/.claude/CLAUDE.md`.

A Vue 3 + Vite + TypeScript + Nuxt UI v4 app built in five layers, with a dev-only board at
`/design-system` that renders every layer from the real code. Tools check the rules below and
their messages name the rule and the fix: read them, don't work around them. This file holds the
direction and the judgment calls the tools can't make.

### Read only what the task needs

This file is the map: after it, open the files you change, their neighbours (test, board cases)
and, for a new screen, `.claude/skills/design-ui/SKILL.md` (for one working surface, its
`canvas.md`). Don't open:

- the README: it is for people;
- `scripts/`: `new` writes the unit with its test or board cases and its wiring, `frame` rewrites
  `ShellView`; both print what they touched; `npm run shot -- --help` prints its usage;
- the guard tests in `src/__tests__/`: they check the board against the code, contrast in both
  themes, whole icon names, property tests for `domain/`, no network in tests and one place per
  fact, and each failure names the rule and the fix;
- the checkers' configs (`eslint.config.ts`, `stylelint.config.mjs`, `.dependency-cruiser.cjs`,
  `knip.json`): their messages name the rule and the fix;
- the board's code beyond `src/design-system/cases/` and the Catalogue sample you copy.

While working, the edit hook and `npm run check` speak up; run `npm run done` once, at the end.
To look at a screen, `npm run shot -- <path>` (desktop and a real 390 px phone, in `shots/`):
read each picture once, and shoot again after a layout change, not after every tweak. `shot` and
`done` stop on their own: no `timeout` wrapper (macOS has none).

## Design System rules

1. Respect the 5-layer hierarchy: `foundations` -> `components` -> `patterns` -> `layouts` -> `views`.
2. Never import stores or services inside `components/`, `patterns/` or `layouts/`: data in through `props`, events out through `emit`.
3. Every token, component, pattern, layout and view shows on the board, with its variants and states (cases in `src/design-system/cases/`, the rest in `src/design-system/tabs/` with mocks in `src/design-system/mocks/`).

### Layer map

| Layer | Folder | Holds |
| ----- | ------ | ----- |
| Foundations | `src/foundations/` | Tokens only (colors, type, spacing, radii, shadows, themes). |
| Components | `src/components/` | Our own presentational pieces, only for what Nuxt UI (`U*`, usable in every layer) lacks. |
| Patterns | `src/patterns/` | Composed blocks: `SearchBar`, `PanelState`, `AppNav`, `ThemePicker`. |
| Layouts | `src/layouts/` | Skeletons made of slots: `AppShellLayout`, `CanvasLayout`, `AuthLayout`. |
| Views | `src/views/` | Routed screens under `ShellView`; the only layer that wires router, stores, services, composables. |

### Supporting folders

- `src/domain/` — the product's rules (a weight, a threshold, a price) as pure, deterministic TypeScript: importable everywhere, imports nothing but `domain/`; the clock and chance come in as arguments. `npm run new -- domain <camelCaseName>`. Its facts too (a location, a runway list, a calibrated factor): each written once, as a named constant with its unit in the name (`CALM_KT`, `UNKNOWN_DB`, `FORECAST_DAYS`), imported by services, views and mocks, and interpolated in text (`{{ CALM_KT }} kt`). A guard test flags a precise number written in two files (sample and fixture data aside) and a constant restated in words.
- `src/services/` — API clients, imported only by views. HTTP goes through `fetchJson` (`services/http.ts`): timeout, cancellation, errors by kind, a parser for every payload. `npm run new -- service <camelCaseName>`.
- `src/composables/` — reactive logic: `useTheme`; `useLoad` turns a service call into what `PanelState` shows (`<PanelState v-bind="x.panel.value" @retry="x.reload">`): `loading | error | empty | ready`, and on a reload the data stays on screen (`refreshing`, then `stale` if it failed).
- `src/stores/` — Pinia stores, imported only by views (add `pinia` and `.use(createPinia())` in `src/main.ts` with the first one).
- `src/design-system/` — the board. `src/__tests__/` — guard tests and the Vitest setup. `scripts/` — scaffolders and setup. `bombadil/` — the UI exploration spec. `tooling/` — the board's dev-server plugin.

### Pick the frame first

Choose the skeleton from what the product is, not from what is on the branch:

- **Several screens and a navigation** (an admin, a CMS): `AppShellLayout`, the default.
- **One working surface** (a map, an editor, a viewer, a live dashboard): `npm run frame -- canvas`.
  `ShellView` then owns a slim header and each screen renders its own `CanvasLayout` (canvas,
  `#overlay`, `#panel`; the panel beside the canvas or as cards over it, as the product asks). A
  sidebar for one or two screens only shrinks the canvas; secondary pages are header links.
- **A centred single task** (sign-in, a form): `AuthLayout`.

`npm run frame -- shell` switches back. Another skeleton is a new layout (`npm run new -- layout …`).

### Purity rules

Pure layers (`components/`, `patterns/`, `layouts/`, and `domain/`) get values as props or
arguments and give back events or results: no stores, services, router, `fetch`, storage or other
globals. Plain links plus `emit`, as `AppNav` does. Style with semantic tokens
(`var(--color-text)`, `var(--space-4)`); raw palette steps live in `themes.css` only, so add a
semantic token there when none fits. The product's own colors (a map ramp, a status) go there
too, in both themes: the board lists them on its own.

### Keep the board in sync

Start every unit with `npm run new -- <component|pattern|layout|view> <Name>`: it creates the
file and wires it into the board (and, for views, the router and nav). Keep the `@scaffold:*`
markers. A component or pattern gets `src/design-system/cases/<layer>/<Name>.ts`, which the tab
renders by itself (no registration), events logged. Edit only that file: one case per variant
and state, the props a real screen would pass, built from `domain/` values, never stores or
services:

```ts
import WindCard from '@/patterns/WindCard.vue'
import { CALM_KT } from '@/domain/wind'
import { defineCases } from '../../cases'

export default defineCases(WindCard, {
  description: 'The wind now and the runway it favours; emits `refresh`.',
  arrange: 'stack', // each case full width (a table, a map); default 'row'
  cases: [
    { name: 'westerly', props: { directionDeg: 240, speedKt: 14 } },
    { name: 'calm', props: { directionDeg: 0, speedKt: CALM_KT } },
  ],
})
```

Data several cases share (a sample day, a list of flights) goes in a module in
`src/design-system/mocks/`, built from `domain/`. A view needs nothing more: `new` lists it in
`mocks/views.ts` and the Views tab previews it. Write a section in a tab by hand only for what
cases can't show (a live switcher, a search over mocks). The board is dev-only: nothing in production
imports `src/design-system/` but the lazy route in `src/router.ts`, and views link to it through
`BOARD_PATH` (`src/boardPath.ts`), which is undefined in a production build.

### Pick Nuxt UI pieces from the Catalogue

The board's **Catalogue** tab shows what Nuxt UI offers in this project's look, family by family,
plus composed samples (a form, a table with its states, a canvas with a panel, a reading page).
Its code is type-checked: copy from it before looking anything up. A `U*` used for the first time
goes on the Components tab too (a guard test says so).

### Tests

- Tests never reach the network: stub it (`vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(...)))`).
- A rule stated in words ("the weight falls with altitude", "never more than three days") is a
  `domain/` function tested as a property with `@fast-check/vitest` over its whole input range,
  then its named edges as examples. Draw physical quantities as integers in their real range
  (`fc.integer`: `fc.double` favours extremes and misses breaks in the middle); for "grows with",
  draw two values independently and sort them.
- UI tests sit next to the file (`// @vitest-environment happy-dom`, `@vue/test-utils`) and assert
  props, slots, events and the four states. Anything that loads shows them with `PanelState`.
- A new screen with rules of its own gets a property in `bombadil/spec.ts`.

### Identity

Never a card tinted with a color and edged with a thicker, darker stroke of it on one side; never
the three-up card row or a grid of equal feature cards. Take repeated forms from the product's
own world: its objects, marks and vocabulary. Colors, fonts, radius and density are the user's,
chosen in the board's Setup tab (`/design-system?tab=setup`) and saved into `src/foundations/`.
For a new screen or block follow `.claude/skills/design-ui/SKILL.md`; for whole-system changes,
`.claude/skills/modify-design/SKILL.md` (Claude Code: `/design-ui`, `/modify-design`).

## Enforcement

dependency-cruiser, ESLint, Stylelint, TypeScript, knip, Prettier, the guard tests in
`src/__tests__/` and Bombadil check every rule above (table in README > Harness for agents).

### Where it runs

- **While you edit** (Claude Code): a hook runs dependency-cruiser, ESLint and Stylelint after each edit under `src/`.
- **On commit**: `npm run check`. Never bypass it with `--no-verify`.
- **Before you hand over**: `npm run done` (`check`, a minute of Bombadil on the production build, then the phone check: over CanvasLayout's canvas, at most a tenth hidden on a 390 px phone). Work is finished when it is green. On a Bombadil violation, read the printed state and the trace before touching the spec; never loosen a property to silence a real bug. Its default properties fail on an uncaught exception, an unhandled rejection, a `console.error`, or an HTTP error on the page's own navigation: an API `fetch` that fails is fine as long as the app shows it instead of logging it with `console.error`.
- **On every PR**: CI runs `check`, `build` and three minutes of Bombadil; all block the merge.

Node: the version in `.nvmrc`. A static host that answers 404 to a deep link instead of serving
`index.html` (GitHub Pages, a bucket, a PR preview): build with `VITE_ROUTER_HISTORY=hash`
(in `.env.production`, which is committed: never a secret there); links made with
`router.resolve(...).href` follow either mode, and a flag in the address (`/?sample=1`) is in
`route.query` in both (the router moves it after the `#`): read it there, not from `location`.

## Commands

```sh
npm run dev                      # dev server; board at /design-system
npm run new -- <kind> <Name>     # component | pattern | layout | view | domain | service
npm run frame -- canvas|shell    # one working surface, or screens with a sidebar
npm run check                    # format, lint (+ boundaries, unused code), types, tests
npm run done                     # check + a minute of Bombadil + phone check: before handing over
npm run shot -- <path…>          # screenshots at desktop and 390 px phone, in shots/
npm run build                    # type-check + production build
```

## Conventions

- `@/` imports from `src/` (relative ones are fine inside `src/design-system/`); `<script setup lang="ts">` with typed `defineProps` / `defineEmits`.
- Export our components' variant types for the mocks; for Nuxt UI use its prop types (`import type { ButtonProps } from '@nuxt/ui'`).
- Prettier formats; ESLint is for correctness.

## Nuxt UI

- Use `U*` components directly, as the docs show; they and composables like `useToast` are auto-imported. Don't wrap one just to rename it.
- Look up the current API, never from memory (Nuxt UI v4 and Tailwind v4 changed a lot): the `nuxt-ui` MCP server (`get-component`, `get-component-metadata`, `search-components`) or <https://ui.nuxt.com/llms.txt>; `context7` for Vue and Tailwind. Never put a context7 key in `.mcp.json` or `.cursor/mcp.json`, nor ask the user to paste one: they run `npm run context7:key` themselves.
- Colors: `primary`, `secondary`, `accent`, `neutral`, `success`, `warning`, `error`, all from our tokens. Colored text uses `--color-*-text`, not the fill.
- Icons: `i-lucide-*`, written whole so the build bundles them (map values to whole names in a lookup table, never assemble them).
- No raw Tailwind colors or arbitrary values (`bg-red-500`, `p-[13px]`); semantic and layout utilities are fine. Links are plain `href`s handled by views; the theme is `useTheme()`.
