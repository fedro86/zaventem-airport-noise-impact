# Zaventem aircraft noise

A dark, map-first dashboard of aircraft noise around Brussels Airport (EBBR / Zaventem), as a
static single page (hash routing, no backend, no API keys).

- **Map**: Leaflet on the Esri dark gray canvas, centred on Zaventem, with the Brussels-Capital
  Region and the Flemish airport belt as faint dashed reference edges (approximate outlines).
- **Noise layer**: a Gaussian kernel density field. Every aircraft adds a kernel at its position
  and along a short stretch of its track. The weight rises with a placeholder dB(A) level
  (`10^(dB/10)`) and falls with altitude (`1 / (1 + (h/600 m)²)`), and the kernel widens with
  altitude. The colours run from dark red to pale amber. It is a **relative field, not a
  regulatory contour**, and the levels are **placeholders, not measurements**. The page says both.
  Rules: `src/domain/noiseField.ts`, `src/domain/noiseLevels.ts`.
- **Aircraft**: OpenSky `states/all` over a study window around Brussels, polled every 30 s only
  when switched on. On any failure (network, CORS, 429, timeout, bad JSON) the page says so and
  shows a bundled sample. `?sample=1` forces the sample (`/?sample=1` or `/#/?sample=1`).
- **Wind**: Open-Meteo (knots): the current wind at EBBR with a compass, the next three local
  days, today excluded, and a wind-only runway hint (`src/domain/windRunway.ts`). Runway 25 is
  kept with at most 5 kt of tailwind and no other runway more than 2 kt better in headwind.
  Under 3 kt it stays on 25.

`npm run dev` opens it at <http://localhost:5173/>; the design board is at `/#/design-system`.

---

## Template: almost-a-cms

A design system maintained by agents.

almost-a-cms is an opinionated Vue 3 + Vite + TypeScript + [Nuxt UI](https://ui.nuxt.com) codebase where UI code is split into **five layers**
with dependencies that point one way only. A dev-only **`/design-system` board** renders every
layer from the real code, with static mocks, so humans and agents can see the whole system at a
glance without keeping Figma files in sync by hand. The layer rules are written down for agents
(`AGENTS.md`) and checked automatically by dependency-cruiser.

This is the first step of the project; the plan is to share it later as an open-source stack.

## The five layers

| # | Layer | Folder | What lives there |
| - | ----- | ------ | ---------------- |
| 1 | **Foundations** | `src/foundations/` | Design tokens as CSS custom properties: color palette, semantic colors, typography, spacing, radii, shadows, z-index, breakpoints, light/dark themes. No logic. |
| 2 | **Components** | `src/components/` | Nuxt UI (`UButton`, `UInput`, ...) is used directly in every layer; this folder holds only our own components, for what Nuxt UI lacks. |
| 3 | **Patterns** | `src/patterns/` | Composed UX blocks: `SearchBar`, `PanelState`, `AppNav`, `ThemePicker` (and, in the demo, `UserMenu`, `ContentMosaic`). |
| 4 | **Layouts** | `src/layouts/` | Page skeletons built only with `<slot>`: `AppShellLayout` (on Nuxt UI's dashboard components), `CanvasLayout` (one full-screen surface with a side panel), `AuthLayout`. |
| 5 | **Views** | `src/views/` | Routed screens that wire real data: `ShellView` (parent: header, nav, theme) with the screens as children (`HomeView`; in the demo, `DashboardView` and `SettingsView`). |

Supporting folders: `src/composables/` (`useTheme`, `useLoad`), `src/stores/` (empty:
add Pinia with the first store), `src/services/` (`http.ts` with `fetchJson`, the base
of every API client) and `src/design-system/` (the dev-only board).
`src/domain/` holds the product's pure rules (plain TypeScript, importable from every layer,
tested as properties with fast-check).

```text
src/
├── main.ts                 # imports foundation CSS, installs router and Nuxt UI
├── App.vue
├── router.ts               # buildRoutes(isDev) + createAppRouter()
├── router.test.ts          # board present in dev routes, absent in prod routes
├── __tests__/              # guard tests: board sync, contrast, agent docs
├── foundations/            # tokens.css, typography.css, themes.css, nuxt-ui.css (bridge)
├── components/             # our own components, for what Nuxt UI lacks
├── patterns/               # SearchBar.vue, PanelState.vue, AppNav.vue
├── layouts/                # AppShellLayout.vue, CanvasLayout.vue, AuthLayout.vue
├── views/                  # ShellView.vue, HomeView.vue
├── design-system/          # DEV ONLY
│   ├── DesignSystemView.vue
│   ├── mocks/
│   └── tabs/               # Foundations, Components, Patterns, Layouts, Views
├── domain/                 # pure rules of the product, each with a property test
├── composables/            # useTheme.ts, useLoad.ts
├── stores/                 # Pinia stores (used only by views)
└── services/               # http.ts (fetchJson) + API clients (used only by views)
```

## Architectural rules

```text
views  ──▶  layouts  ──▶  patterns  ──▶  components  ──▶  foundations
```

1. **One direction only.** Each layer imports only from the layers below it. A component never imports a pattern, a layout or a view.
2. **Pure UI layers.** `components/`, `patterns/` and `layouts/` receive data through `props`, talk upward through `emit`, and expose `<slot>`s. They never import stores or services, not even through a composable.
3. **Views wire data.** Only `views/` import `stores/` and `services/`.
4. **Keep the board in sync.** Any new or changed token, component, pattern or layout must show up in the matching tab under `src/design-system/tabs/`, with all main variants and states, using mocks from `src/design-system/mocks/`.
5. **The board is dev-only.** No production code imports `src/design-system/`, except the dev-only lazy route in `src/router.ts`.

The full rules for agents are in [`AGENTS.md`](./AGENTS.md), the single source of truth. Claude Code
(v2.1.277 or later), Cursor and Codex all read it natively, so there is no `CLAUDE.md`: Claude Code
would read that instead (a guard test refuses one).

## The `/design-system` board

Run `npm run dev` and open <http://localhost:5173/design-system>. It has seven tabs:

- **Foundations:** palette scales (each step with its hex and readable label color), semantic colors, typography scale, spacing, radii, shadows, light/dark themes.
- **Components:** every base component with its variants and states (default, disabled, error, ...).
- **Patterns:** composed patterns with mock data, working interactions and an event log.
- **Layouts:** skeletons with visible slot placeholders in resizable frames, to check responsive behavior.
- **Views:** links to each view plus a live preview against the stub API.
- **Setup:** a design editor for the foundations (primary, secondary and accent scales from 50 to 950, tinted neutrals, font pairings with typographic advice, type scale, radius, density, shadows) with a live preview in both themes and a WCAG contrast table. Save writes the values into `src/foundations/` through a dev-server-only Vite plugin (`tooling/design-tokens-plugin.ts`), which also installs the chosen web fonts (self-hosted Fontsource packages).
- **Catalogue:** what Nuxt UI offers, in the project's look: six families (input, actions, data display, feedback, overlays, navigation), each component marked "in use" or "not used yet", and four composed samples (a settings form, a table in its four states, a canvas with a side panel, a reading page). Its code is type-checked, so agents copy from it.

**The board is not in production builds.** `src/router.ts` registers the route only when
`import.meta.env.DEV` is true, through a lazy `import()`. Vite replaces that flag with `false` in
production, so the whole branch (and the board chunk) is removed. `src/router.test.ts` checks
the route table, and the verification steps below check the built `dist/`.

## Scripts

| Script | What it does |
| ------ | ------------ |
| `npm run dev` | Vite dev server (includes `/design-system`). |
| `npm run build` | Type-checks with `vue-tsc`, then runs the Vite production build (no board). |
| `npm run preview` | Serves the production build locally. |
| `npm run new -- <kind> <Name>` | Scaffolds a `component`, `pattern`, `layout` or `view` already wired into the board (and, for views, into the router and nav), a `domain` rule with its property test, or a `service` on `fetchJson` with its test. |
| `npm run frame -- canvas\|shell` | Switches the app's frame: `canvas` (one working surface: `ShellView` on `CanvasLayout` with a slim header) or `shell` (several screens: sidebar and navbar). Keeps the brand and the screens. |
| `npm run format` / `format:check` | Prettier. |
| `npm run lint` | ESLint, Stylelint **and** the dependency-cruiser boundary check. |
| `npm run lint:eslint` | ESLint only (code quality + purity of the UI layers). |
| `npm run lint:styles` | Stylelint only (tokens instead of hard-coded values). |
| `npm run lint:boundaries` | dependency-cruiser only (`.dependency-cruiser.cjs`). |
| `npm run typecheck` | `vue-tsc --build` (no emit). |
| `npm run test` | Vitest: router guard, board-sync and agent-docs guards, component tests. |
| `npm run check` | `format:check` + `lint` + `typecheck` + `test`. Runs on pre-commit and in CI. |
| `npm run test:ui` | Property-based UI test: builds, serves the build and lets [Bombadil](https://antithesishq.github.io/bombadil/) explore it for 2 minutes against `bombadil/spec.ts`. Flags: `--time-limit=10m`, `--headed`, `--no-build`. macOS (Apple silicon) and Linux, needs Chrome. Also runs in CI (job `ui`). |

Requires Node 22, 24 or ≥ 26 (see `.nvmrc`); dependency-cruiser does not run on odd releases such as 25.

## Start a new project

1. On GitHub, **Use this template**, then clone the new repository.
2. In Claude Code, run **`/init-design`**. It asks only for the package manager (npm, pnpm, yarn, bun), the project name and whether to keep the template's demo (default: no), sets them up (`scripts/init-project.mjs`), and opens the board's Setup tab, where you choose the look.
3. Later, adjust with **`/modify-design <what to change>`**, or reopen the Setup tab.
4. Design new screens and blocks with **`/design-ui <what to build>`**: it plans on your tokens and layers, builds with Nuxt UI and keeps the board in sync.

Without Claude Code: `node scripts/init-project.mjs --name my-app --pm pnpm`, then `pnpm run dev` and open `/design-system?tab=setup`.

## Harness for agents

`AGENTS.md` holds the direction and the judgment calls; tools check everything else, and each
message names the rule and the fix.

| Rule | Checked by |
| ---- | ---------- |
| Layer direction, stores/services only in views, dev-only board, no `vue-router`/`pinia` in pure layers | dependency-cruiser (`.dependency-cruiser.cjs`, `npm run lint:boundaries`) |
| No globals (`window`, `fetch`, `localStorage`, ...), `<RouterLink>` or `$route` in pure layers | ESLint (`app/pure-layers`) |
| `domain/` is pure and deterministic: no app imports, no UI framework, no globals, no clock or randomness | dependency-cruiser (`domain-is-pure`, `domain-no-frameworks`) + ESLint (`app/pure-layers`, `app/domain-deterministic`) |
| HTTP only through `fetchJson` in a service (the board aside) | ESLint (`app/http-only-here`) |
| Tokens only, no raw palette outside foundations | Stylelint (`npm run lint:styles`) |
| No raw palette or arbitrary-value utility classes (`bg-red-500`, `p-[13px]`) | ESLint (`app/token-classes`) |
| Accessible templates (labels, alt text, keyboard with mouse handlers) | ESLint (`eslint-plugin-vuejs-accessibility`) |
| Indexing an array or record can be `undefined` | TypeScript (`noUncheckedIndexedAccess`) |
| No unused files, exports or dependencies | knip (`knip.json`, `npm run lint:unused`) |
| Formatting | Prettier (`npm run format:check`) |
| Board shows every token, component (ours, and every `U*` used in components, patterns and views), pattern, layout and view | `src/__tests__/board-sync.test.ts` |
| Text and controls readable (WCAG AA) in both themes | `src/__tests__/contrast.test.ts` |
| Icons written whole, so the build bundles them | `src/__tests__/icons.test.ts` |
| Tests never reach the network | `src/__tests__/setup.ts` + `network.test.ts` |
| Every `domain/` module with logic has a fast-check property test | `src/__tests__/domain.test.ts` |
| The frame switch keeps the brand and the screens | `src/__tests__/frame.test.ts` |
| `AGENTS.md` stays the only agent rules file | `src/__tests__/agent-docs.test.ts` |
| The demo strips cleanly | `src/__tests__/demo.test.ts` + CI job `demo-strip` |
| Board absent from production | `src/router.test.ts` + CI grep of `dist/` |
| The built app survives random exploration: no uncaught, console or HTTP errors, consistent theme, nav agrees with the URL, no board, plus each screen's properties | Bombadil (`bombadil/spec.ts`, `npm run test:ui`, CI job `ui`) |

Where it runs:

- **While editing** — `.claude/settings.json` registers a Claude Code PostToolUse hook (`scripts/agent-check.mjs`): after each edit under `src/` it runs dependency-cruiser, ESLint and Stylelint and sends violations back to the agent.
- **On commit** — `simple-git-hooks` runs `npm run check` (installed by `npm install` via `prepare`; run `npx simple-git-hooks` if your npm blocks install scripts).
- **Before handing over** — `npm run done`: `check`, then one minute of Bombadil on the production build (skipped with a notice where Bombadil has no binary: it ships for macOS on Apple silicon and Linux).
- **On pull requests** — `.github/workflows/check.yml` runs `check` and `build` and verifies the board is not in `dist/`; its `ui` job lets Bombadil explore the built app for 3 minutes and uploads the trace on a violation. Both block the merge.

## Why dependency-cruiser for boundaries

Forbidden imports are checked with [dependency-cruiser](https://github.com/sverweij/dependency-cruiser)
rather than `eslint-plugin-boundaries`:

- **Made for module graphs.** It checks architecture rules against the dependency graph and prints a clear report: rule name, offending edge, and an explanation of the fix. That suits agents better than ESLint element configs.
- **Vue SFCs, TypeScript and path aliases out of the box.** It parses `.vue` files, follows `import type` edges, and resolves the `@/` alias from `tsconfig.app.json`. It can also forbid *transitive* reachability (a component that reaches a store through a composable).
- **ESLint stays about code quality.** Import architecture lives in one declarative file, `.dependency-cruiser.cjs`. ESLint only adds what an import graph cannot see: globals (`fetch`, `localStorage`, ...), `<RouterLink>` and `$route` inside the pure layers.

Enforced rules (see `.dependency-cruiser.cjs`):

- `views → layouts → patterns → components → foundations`, one direction only;
- `components/`, `patterns/` and `layouts/` must not import `stores/` or `services/`, directly or transitively, nor `vue-router` or `pinia`;
- `stores/` and `services/` may be imported only by `views/`;
- `foundations/` must not import any other `src/` module;
- `composables/`, `stores/` and `services/` must not import UI layers;
- `src/design-system/` must not be imported by production code, except by `src/router.ts`; the board itself must not import stores or services;
- no circular dependencies, no unresolvable imports.

## Repository layout note

The original architecture spec places the app under `frontend/src/`. Here the Vue app sits at
the **repo root** (`src/`, `index.html`, `vite.config.ts`, ...) because this repository *is* the
design-system package. If a backend is added later, the app can move into a `frontend/` folder
without changing the layer structure.

## Docs for agents

`.mcp.json` (Claude Code) and `.cursor/mcp.json` (Cursor) configure two remote MCP servers, so agents read current APIs instead of guessing:

- **nuxt-ui** (official): Nuxt UI components, props, slots, theming and examples.
- **context7**: Vue and Tailwind CSS v4 docs. It works without a key; for higher limits get a free key at <https://context7.com/dashboard> and run `npm run context7:key` in your own terminal (stored in your local Claude Code config, never in the repo).

Vue has no official MCP server; agents are pointed to <https://vuejs.org/llms.txt>.
