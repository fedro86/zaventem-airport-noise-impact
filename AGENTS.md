# AGENTS.md — almost-a-cms

> **The single source of agent rules for this repository**, read natively by Claude Code
> (v2.1.277 or later), Cursor, Codex and the other agents that follow the `AGENTS.md`
> convention. Don't add a `CLAUDE.md`: Claude Code reads `AGENTS.md` only when there is none
> (`src/__tests__/agent-docs.test.ts` fails if one appears). Put Claude-only notes in your own
> `~/.claude/CLAUDE.md`.

almost-a-cms is a Vue 3 + Vite + TypeScript + Nuxt UI design system maintained by agents. UI code is split
into five layers, and a dev-only `/design-system` board renders every layer from the real code.

## Design System rules

1. Respect the 5-layer hierarchy: `foundations` -> `components` -> `patterns` -> `layouts` -> `views`.
2. Never import global stores or API services inside `components/`, `patterns/` or `layouts/`: use only `props` and `emit`.
3. Whenever you create or change a token, a component, a pattern, a layout or a view, update the matching tab in `src/design-system/tabs/`, showing all main variants and states with mock data from `src/design-system/mocks/`.

### Layer map

| # | Layer | Folder | Responsibility | May import |
| - | ----- | ------ | -------------- | ---------- |
| 1 | Foundations | `src/foundations/` | Tokens only: colors, typography, spacing, radii, shadows, z-index, breakpoints, themes. No logic. | nothing in `src/` |
| 2 | Components | `src/components/` | Nuxt UI (`U*`) is the component library, usable in every layer. This folder holds only our own presentational components, for what Nuxt UI lacks (in the template's demo: `AppLogo`, `LayerStack`, `ContentTile`). | foundations, components |
| 3 | Patterns | `src/patterns/` | Composed UX blocks built from Nuxt UI and our components (`SearchBar`, `EmptyState`, `AppNav`, `ThemePicker`; in the demo also `UserMenu`, `ContentMosaic`). | components, foundations |
| 4 | Layouts | `src/layouts/` | Spatial skeletons built with `<slot>`, on Nuxt UI's layout components where they fit; no business data (`AppShellLayout` on `UDashboardGroup`, `CanvasLayout`, `AuthLayout`). | patterns, components, foundations |
| 5 | Views | `src/views/` | Routed screens (`ShellView` parent + child screens); the only layer that wires router, stores, services and composables. | every layer above, `stores/`, `services/`, `composables/` |

Dependencies point one way only:

```text
views  ──▶  layouts  ──▶  patterns  ──▶  components  ──▶  foundations
```

Supporting folders:

- `src/composables/` — reusable reactive logic (e.g. `useTheme`). Must not import UI layers or the board.
- `src/stores/` — Pinia stores (add `pinia` and `.use(createPinia())` in `src/main.ts` with the first one). Imported **only** by `views/`.
- `src/services/` — API clients (currently an in-memory stub). Imported **only** by `views/`.
- `src/design-system/` — the dev-only board (see below).
- `src/__tests__/` — repository guard tests (board sync, contrast, agent docs). Test-only.
- `scripts/` — the `npm run new` scaffolder, the one-time `init-project.mjs` and the Claude Code hook (`agent-check.mjs`).
- `tooling/` — the dev-server plugin that lets the board's Setup tab save tokens (`design-tokens-plugin.ts`). Never part of a production build.
- `bombadil/` — the [Bombadil](https://antithesishq.github.io/bombadil/) specification (`spec.ts`) for the property-based UI test of the production build (`npm run test:ui`). Test-only.

### Pick the frame first

Before building a product or a new screen, choose its skeleton from what the product is, not
from what happens to be on the branch:

- **Several screens and a navigation** (an admin, a CMS, settings): `AppShellLayout` (sidebar,
  navbar, scrolling body), wired once in `ShellView`.
- **One working surface** (a map, an editor, a viewer, a live dashboard): `CanvasLayout`. The
  canvas goes edge to edge with a side panel beside it; on small screens the panel follows the
  canvas. Don't wrap it in the app shell: a sidebar for one or two screens only shrinks the
  canvas. Secondary pages (an "about the method") are links in the header or the panel.
- **A centred single task** (sign-in, a form): `AuthLayout`.

`ShellView` uses `AppShellLayout` by default; for a one-surface product, render `CanvasLayout`
there instead (or route straight to the screen). Another skeleton is a new layout
(`npm run new -- layout …`), shown on the board like the others.

### Purity rules

- `components/`, `patterns/` and `layouts/` are **pure**: data in via `props` (or `v-model`), events out via `emit`, content via `<slot>`.
- They must not import `stores/` or `services/`, directly or transitively (e.g. through a composable).
- They must not read the router, `fetch`, `localStorage`, or any other global side effect. No `vue-router` / `pinia` imports, no `<RouterLink>`, no `$route`: render plain links and `emit` (see `AppNav`).
- Style with semantic tokens from `src/foundations/` (`var(--color-text)`, `var(--space-4)`, ...); never hard-code colors or spacing. Raw palette tokens (`--color-neutral-0`, `--color-primary-500`, ...) belong in `themes.css` only: if no semantic token fits, add one there.
- `views/` is the only place where real data (stores, services, composables) meets layouts and patterns.

### Keep the board in sync

Any change to a token, component, pattern or layout is incomplete until the board shows it:

| You changed... | Update |
| -------------- | ------ |
| `src/foundations/*.css` | `src/design-system/tabs/FoundationsTab.vue` + `src/design-system/mocks/foundations.ts` |
| `src/components/*.vue`, or a `U*` component used for the first time | `src/design-system/tabs/ComponentsTab.vue` + `src/design-system/mocks/components.ts` |
| `src/patterns/*.vue` | `src/design-system/tabs/PatternsTab.vue` + `src/design-system/mocks/patterns.ts` |
| `src/layouts/*.vue` | `src/design-system/tabs/LayoutsTab.vue` (visible slot placeholders) |
| `src/views/*.vue` or a route | `src/design-system/tabs/ViewsTab.vue` + `src/design-system/mocks/views.ts` |

Show every variant and the main states (`default`, `hover`, `focus`, `disabled`, `error` where applicable), using static mocks — never real stores or services.

Start new units with the scaffolder: it creates the file **and** wires it into mocks, tab (and, for views, route + nav), so the board-sync test passes from the first commit:

```sh
npm run new -- pattern UserCard      # or: component StatCard | layout SplitLayout | view ReportsView
```

Keep the `@scaffold:*` marker comments in the tabs, `src/router.ts`, `src/views/ShellView.vue` and `src/design-system/mocks/views.ts`.

### The board is dev-only

- `/design-system` is registered in `src/router.ts` only when `import.meta.env.DEV` is true, via a lazy `import()`. Production builds strip it.
- No production file may import from `src/design-system/`. The single allowed reference is that lazy route in `src/router.ts`.
- The board may import any layer (it is a viewer), but must not import `stores/` or `services/` directly.

## Enforcement

Every rule above is checked by a tool. Each error message names the rule and the fix: read it.

| Rule | Checked by |
| ---- | ---------- |
| Layer direction, stores/services only in views, dev-only board, no `vue-router`/`pinia` in pure layers | dependency-cruiser (`.dependency-cruiser.cjs`, `npm run lint:boundaries`) |
| No globals (`window`, `fetch`, `localStorage`, ...), `<RouterLink>` or `$route` in pure layers | ESLint (`eslint.config.ts`, `app/pure-layers`) |
| Tokens only, no raw palette outside foundations | Stylelint (`stylelint.config.mjs`, `npm run lint:styles`) |
| No raw palette or arbitrary-value utility classes (`bg-red-500`, `p-[13px]`) | ESLint (`app/token-classes`) |
| Board shows every token, component (ours, and every `U*` used in components, patterns and views), pattern, layout and view | `src/__tests__/board-sync.test.ts` |
| Text and controls readable (WCAG AA) in both themes | `src/__tests__/contrast.test.ts` (pairs in `src/design-system/setup/contrast.ts`) |
| `AGENTS.md` stays the only agent rules file (no `CLAUDE.md`) | `src/__tests__/agent-docs.test.ts` |
| Board absent from production | `src/router.test.ts` + CI grep of `dist/` |
| Formatting | Prettier (`npm run format:check`) |
| Icons written whole, so the build bundles them (no runtime fetch) | `src/__tests__/icons.test.ts` |
| The built app survives random exploration: no uncaught errors, console errors or HTTP errors, consistent theme, nav agrees with the URL, no board (plus the properties of each screen) | Bombadil (`bombadil/spec.ts`, `npm run test:ui`; CI job `ui`, not blocking yet) |

Where it runs:

- **While an agent edits** — `.claude/settings.json` registers a PostToolUse hook (`scripts/agent-check.mjs`) that runs dependency-cruiser, ESLint and Stylelint after every edit under `src/` and feeds violations back to the agent.
- **On commit** — `simple-git-hooks` runs `npm run check` as a pre-commit hook (installed by `npm install`; run `npx simple-git-hooks` if your npm blocks install scripts). Never bypass it with `--no-verify`.
- **On every PR** — `.github/workflows/check.yml` runs `npm run check` and `npm run build`, then checks that the board is not in `dist/`. A second job, `ui`, explores the built app with Bombadil for 3 minutes and uploads the trace on a violation.
- **Before you hand over a new screen or flow** — run `npm run test:ui` (macOS on Apple silicon or Linux; needs Chrome). It is not in `check`: it takes minutes. When a property is violated, read the printed state and the trace (`npx bombadil browser inspect bombadil-output/trace.bin`) before touching the spec: tolerate a transient state with `eventually(...).within(...)` only when the screenshot shows the app catching up, never to silence a real bug. New screens with their own rules get a property in `bombadil/spec.ts`.

Node: use the version in `.nvmrc` (dependency-cruiser refuses odd/EOL Node releases such as 25).

## Design workflow

- **`/init-design`** (Claude Code skill, once per project): asks only for the package manager, the project name and whether to keep the template's demo (default: no), runs `scripts/init-project.mjs`, then opens the board's **Setup** tab (`/design-system?tab=setup`). All visual choices are made there, not in the terminal.
- **Setup tab**: primary, secondary and accent colors (with harmony suggestions), neutral tint, status colors, typography (curated font pairings with the reason they work, separate heading / body / code fonts, heading weight and letter-spacing, body size, scale and line height, with live advice on the choice), radius, density, shadows. Each color, status colors included, becomes a 50–950 scale in OKLCH (`src/design-system/setup/`) with the chosen color at 500; grays carry a hint of hue (rich blacks) and shadows are tinted with the darkest neutral. The label color on each fill (`--color-on-*`) and the step used for colored text (`--color-*-text`) are picked for contrast. The Nuxt UI components and the palettes preview live in both themes with a contrast table, and Save writes only the touched groups into `src/foundations/` (`tokens.css`, `typography.css`, and the `--color-on-*` / `--color-*-text` values of `themes.css`) through the dev-server plugin. Web fonts are self-hosted Fontsource packages from the catalogue in `src/design-system/setup/fonts.ts`: the preview loads them from a CDN, and saving the fonts installs the packages with the project's package manager and rewrites the imports in `src/foundations/fonts.css` (nothing is written if the install fails).
- **`/modify-design <request>`** (Claude Code skill): plain-language adjustments, made on tokens first, then `check`.
- **`/design-ui <request>`** (Claude Code skill): design and build a new screen or block (a home page, a logo, a user menu) with a distinct look inside the system: a plan mapped to tokens and layers first, Nuxt UI first, scaffolded units, board in sync, screenshots in both themes, then `check`. Whole-system changes go through `/modify-design`.
- **Identity, not templates.** Never build a card tinted with a color and edged with a thicker, darker stroke of it on one side (top or left): even a single one reads as an LLM-made page. Nor the three-up card row (equal cards, numbered circle, title, muted sentence, chip) or a grid of equal feature cards. Take repeated blocks from the product's own world (what the product is about: its objects, its marks, its vocabulary). Details in `.claude/skills/design-ui/SKILL.md` > Never in this project.

The Setup tab only changes values of tokens that already exist. New tokens are added by hand (and to `mocks/foundations.ts`).

## Commands

```sh
npm run dev            # Vite dev server; board at http://localhost:5173/design-system
npm run build          # vue-tsc + production build
npm run new -- <kind> <Name>   # scaffold component | pattern | layout | view, wired into the board
npm run format         # Prettier --write
npm run lint           # ESLint + Stylelint + dependency-cruiser boundaries
npm run typecheck      # vue-tsc
npm run test           # Vitest (guards + component tests)
npm run check          # format:check + lint + typecheck + test (pre-commit and CI)
npm run test:ui        # build + vite preview + Bombadil, 2 min (flags: --time-limit=10m, --headed, --no-build)
```

## Conventions

- Use the `@/` alias for imports from `src/`. Relative imports are fine inside `src/design-system/`.
- `<script setup lang="ts">` in every SFC. Type props with `defineProps<...>()` and events with `defineEmits<...>()`.
- Export variant/tone types from our own components (`export type StatCardVariant = ...`) so mocks can reuse them; for Nuxt UI use its prop types (`import type { ButtonProps } from '@nuxt/ui'`).
- Component and pattern tests sit next to the file (`SearchBar.test.ts`), start with `// @vitest-environment happy-dom`, mount with `@vue/test-utils` and assert on props, slots and emitted events — see `SearchBar.test.ts`.
- Formatting is Prettier's job (`.prettierrc.json`); ESLint is for correctness only. Markdown is not auto-formatted.
- Repository layout: the Vue app lives at the repo root (`src/`), not in `frontend/src/` as in the original spec; see README.

## Nuxt UI and docs for agents

The stack is fixed: Vue 3 + Vite + TypeScript, with [Nuxt UI](https://ui.nuxt.com) v4 (Tailwind CSS v4 + Reka UI) as the component library.

- **Use Nuxt UI components directly, in every layer**, as its docs show: `<UButton color="accent" variant="soft">`, `<UFormField label="Email"><UInput v-model="email" /></UFormField>`. No import is needed: `U*` components and Nuxt UI composables (`useToast`, ...) are auto-imported (`vite.config.ts`; types in `components.d.ts` / `auto-imports.d.ts`, regenerated by `npm run dev` or `npm run build`, commit them). Don't wrap a `U*` component just to rename it; create a component in `src/components/` only for what Nuxt UI doesn't offer (our own components are imported explicitly).
- **Look up the current API before writing code, never from memory**: props, slots and theme keys changed between Nuxt UI v2, v3 and v4, and Tailwind v4 differs from v3. Two MCP servers are configured (`.mcp.json` for Claude Code, `.cursor/mcp.json` for Cursor):
  - `nuxt-ui` (official, <https://ui.nuxt.com/mcp>) for components, their Tailwind classes and theming: `search-components`, `get-component`, `get-component-metadata`, `search-documentation`, `list-examples`. Without MCP, read <https://ui.nuxt.com/llms.txt> and the raw page it links (`https://ui.nuxt.com/raw/docs/components/<name>.md`).
  - `context7` (<https://mcp.context7.com/mcp>) for Vue and for the rest of Tailwind CSS v4: `resolve-library-id` (e.g. "vue", "tailwindcss"), then `query-docs`. It works without an API key, with lower rate limits. To use a key (free at <https://context7.com/dashboard>), the user runs `npm run context7:key` in their own terminal: it adds a local-scope `context7` entry with the key, which Claude Code prefers over the keyless one in `.mcp.json` (local > project > user), stored outside the repository. Never put a key in `.mcp.json` or `.cursor/mcp.json`, and never ask the user to paste one into the chat.
  - Vue has no official MCP server. Its docs index for agents is <https://vuejs.org/llms.txt> (each page also has a `.md` version).
- **Icons**: `i-lucide-*` names (`<UButton icon="i-lucide-settings">`, nav items' `icon`). They are bundled at build time from `@iconify-json/lucide`: the scan (`icon.clientBundle.scan` in `vite.config.ts`) finds every name written **whole** in `src/`, `.ts` files included, so nothing is fetched at runtime. A name assembled at runtime (`` `i-lucide-${kind}` ``) is invisible to it and would be downloaded from the Iconify API: map values to whole names in a lookup table instead (`{ rain: 'i-lucide-cloud-rain' }`). Another collection needs its `@iconify-json/*` package first. Browse names at <https://icones.js.org/collection/lucide>.
- **Colors**: `primary`, `secondary`, `accent`, `neutral`, `success`, `warning`, `error`. The look comes from our tokens: `src/foundations/nuxt-ui.css` maps Nuxt UI's `--ui-*` variables onto them, and `tooling/nuxt-ui-theme.ts` gives buttons and badges our text colors: the label on a solid fill (`--color-on-*`) and the color of text on the page for the other variants (`--color-*-text`, e.g. `--color-warning-text`). For colored text of your own, use `--color-*-text`, not the fill color. Change tokens (or use the Setup tab), not the mapping.
- **No raw Tailwind colors or arbitrary values** (`bg-red-500`, `text-[#fff]`, `p-[13px]`): ESLint refuses them. Semantic utilities (`text-muted`, `bg-elevated`, `text-primary`) and layout utilities (`flex`, `w-full`, `gap-2`) are fine.
- **Pure layers stay pure.** Nuxt UI's router integration is off (`router: false`) and so is its color mode (`colorMode: false`): links are plain `href`s handled by views, and the theme is `useTheme()`.
