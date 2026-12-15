# Zaventem aircraft noise

A dark, map-first dashboard of aircraft noise around Brussels Airport (EBBR / Zaventem). Static
site, no backend, no API key.

- **Map**: Leaflet on the Esri dark gray canvas, centred on the airport, with the
  Brussels-Capital Region and the Flemish airport belt as faint dashed reference edges
  (approximate, hand-traced outlines).
- **Noise layer**: a Gaussian kernel density field. Each aircraft adds kernels at its position and
  on a short stretch of its track (recorded for the sample, projected back from speed, heading
  and climb rate for live positions: same code). The weight rises with a placeholder dB(A) level
  and falls with altitude; the colour runs from pale amber to dark red. It is a **relative field,
  not a regulatory contour**, and the levels (`src/domain/noise.ts`, by ADS-B emitter category and
  ICAO type) are **placeholders, not measurements**. The page says both.
- **Aircraft**: OpenSky Network `states/all` for a window around Brussels, once on load and every
  30 s when polling is turned on. If OpenSky cannot be reached, the page says so and shows a
  bundled sample; `?sample=1` forces the sample.
- **Wind**: Open-Meteo (knots): current wind with a compass, gust, sky and model time; the next
  three local days; and a wind-only runway hint (25 toward Brussels, 07 toward the eastern
  Flemish belt, 01/19 the cross runway). Refresh on demand.
- **Resilience**: every panel has loading, error, empty and ready states; failures stay in their
  panel and the map keeps working. Works from 390 px wide.
- **Routes**: hash routing (`/#/`, `/#/method`), because the preview host serves `dist/` without
  rewrite rules.

Code: `src/domain/` (pure model: noise table, kernels, density, runway hint), `src/services/`
(OpenSky, Open-Meteo, sample), `src/components/NoiseMap.vue`, the panels in `src/patterns/`, the
wiring in `src/views/NoiseMapView.vue`. Tests mock `fetch` and never reach the network.

> Known limit: OpenSky answers browsers only from its own origin (CORS), so from any other
> domain the live request fails and the sample is shown, with that notice.

The project is built on the almost-a-cms template, described below.

---

## almost-a-cms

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
| 3 | **Patterns** | `src/patterns/` | Composed UX blocks: `SearchBar`, `EmptyState`, `AppNav`, `UserMenu`, `ContentMosaic`, `ThemePicker`. |
| 4 | **Layouts** | `src/layouts/` | Page skeletons built only with `<slot>`: `AppShellLayout` (on Nuxt UI's dashboard components), `AuthLayout`. |
| 5 | **Views** | `src/views/` | Routed screens that wire real data: `ShellView` (parent: header, nav) with `NoiseMapView` and `MethodView` as children. |

Supporting folders: `src/composables/` (`useTheme`), `src/stores/` (empty for now),
`src/services/` (API clients), `src/domain/` (pure TypeScript model) and `src/design-system/` (the
dev-only board).

```text
src/
├── main.ts                 # imports foundation CSS, installs Pinia, router and Nuxt UI
├── App.vue
├── router.ts               # buildRoutes(isDev) + createAppRouter()
├── router.test.ts          # board present in dev routes, absent in prod routes
├── __tests__/              # guard tests: board sync, contrast, agent docs
├── foundations/            # tokens.css, typography.css, themes.css, nuxt-ui.css (bridge)
├── components/             # our own components, for what Nuxt UI lacks (AppLogo, LayerStack, ContentTile)
├── patterns/               # SearchBar.vue, EmptyState.vue, AppNav.vue
├── layouts/                # AppShellLayout.vue, AuthLayout.vue
├── views/                  # ShellView.vue, NoiseMapView.vue, MethodView.vue
├── design-system/          # DEV ONLY
│   ├── DesignSystemView.vue
│   ├── mocks/
│   └── tabs/               # Foundations, Components, Patterns, Layouts, Views
├── composables/            # useTheme.ts
├── stores/                 # (empty; used only by views)
├── domain/                 # pure model: noise, kde, runway, weather, geo
└── services/               # opensky.ts, openMeteo.ts, sampleTraffic.ts (used only by views)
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

Run `npm run dev` and open <http://localhost:5173/#/design-system>. It has six tabs:

- **Foundations:** palette scales (each step with its hex and readable label color), semantic colors, typography scale, spacing, radii, shadows, light/dark themes.
- **Components:** every base component with its variants and states (default, disabled, error, ...).
- **Patterns:** composed patterns with mock data, working interactions and an event log.
- **Layouts:** skeletons with visible slot placeholders in resizable frames, to check responsive behavior.
- **Views:** links to each view plus a live preview against the stub API.
- **Setup:** a design editor for the foundations (primary, secondary and accent scales from 50 to 950, tinted neutrals, font pairings with typographic advice, type scale, radius, density, shadows) with a live preview in both themes and a WCAG contrast table. Save writes the values into `src/foundations/` through a dev-server-only Vite plugin (`tooling/design-tokens-plugin.ts`), which also installs the chosen web fonts (self-hosted Fontsource packages).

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
| `npm run new -- <kind> <Name>` | Scaffolds a `component`, `pattern`, `layout` or `view` already wired into the board (and, for views, into the router and nav). |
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
2. In Claude Code, run **`/init-design`**. It asks only for the package manager (npm, pnpm, yarn, bun), and the project name, sets them up (`scripts/init-project.mjs`), and opens the board's Setup tab, where you choose the look.
3. Later, adjust with **`/modify-design <what to change>`**, or reopen the Setup tab.
4. Design new screens and blocks with **`/design-ui <what to build>`**: it plans on your tokens and layers, builds with Nuxt UI and keeps the board in sync.

Without Claude Code: `node scripts/init-project.mjs --name my-app --pm pnpm`, then `pnpm run dev` and open `/#/design-system?tab=setup`.

## Harness for agents

The rules in `AGENTS.md` are enforced at three moments:

- **While editing** — `.claude/settings.json` registers a Claude Code PostToolUse hook (`scripts/agent-check.mjs`). After each edit under `src/` it runs dependency-cruiser, ESLint and Stylelint and sends violations back to the agent.
- **On commit** — `simple-git-hooks` runs `npm run check` (installed by `npm install` via `prepare`).
- **On pull requests** — `.github/workflows/check.yml` runs `check`, `build`, and verifies the board is not in `dist/`. Its `ui` job lets Bombadil explore the built app for 3 minutes (`bombadil/spec.ts`; not blocking yet) and uploads the trace on a violation.

Guard tests turn the "keep in sync" rules into failures with actionable messages:
`src/__tests__/board-sync.test.ts` (every token, component, pattern, layout and view is on the board),
`src/__tests__/agent-docs.test.ts` (`AGENTS.md` stays the only agent rules file)
and `src/__tests__/contrast.test.ts` (text and controls meet WCAG AA in both themes).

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
