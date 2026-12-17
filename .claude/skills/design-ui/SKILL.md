---
name: design-ui
description: Design and build a new screen or UI block of an almost-a-cms project (a home or landing page, a dashboard, an empty state, a logo, a user menu) with a distinct, intentional look that stays inside the design system — tokens, the five layers, Nuxt UI and the board. Use when the user asks for a new page or a redesign ("make the home a real product page", "a nicer empty state", "design a logo"), or runs /design-ui. For changing the look of the whole system (colors, fonts, spacing) use /modify-design instead.
argument-hint: "<what to design, in your own words>"
---

# /design-ui

Request: $ARGUMENTS

Ideas adapted from Anthropic's `frontend-design` skill (Apache-2.0), rewritten for this
repository: here the visual identity lives in the tokens, so a page makes its choices
**inside** the design system, never beside it.

## 1. Ground it in the product

Read `package.json` (name, description) and the README to know what the product is, who uses it
and what this screen is for. If that is unclear, propose one concrete subject, audience and job
in one sentence and go on with it; ask only if the request cannot be understood without an
answer. Distinctive choices come from the subject's own world (its materials, vocabulary,
objects), not from a style that would fit any product.

## 2. Plan before code

Write a short plan in the conversation, then review it against the request before building.

- **Color** — name the roles you will use and where: `--color-primary`, `secondary`, `accent`,
  the neutrals (`--color-bg`, `surface`, `border`, `text`, `text-muted`), status colors only for
  status. Never invent hex values or use palette steps (`--color-primary-300`) outside
  `src/foundations/`. Tints and mixes are fine when they are built from semantic tokens
  (`color-mix(in oklab, var(--color-primary) 16%, var(--color-bg))`). If the design needs a
  color role that does not exist, add a semantic token to `themes.css` for **both** themes,
  plus a contrast pair in `src/design-system/setup/contrast.ts` if it carries text.
- **Type** — the page uses `--font-heading`, `--font-sans`, `--font-mono` and the `--text-*`
  scale. A page never picks its own typeface: a different face is a system decision (Setup tab or
  `/modify-design`, from the catalogue in `src/design-system/setup/fonts.ts`). Personality comes
  from how you use the scale: size jumps, weight (`--weight-heading`), tracking, measure.
- **Frame** — decide it first, from what the product is, not from what is already on the
  branch (`AGENTS.md` > Pick the frame first):
  - several screens and a navigation (an admin, a CMS, settings) → `AppShellLayout`;
  - one working surface (a map, an editor, a viewer, a live dashboard) → `CanvasLayout`: the
    canvas edge to edge, its panel beside it or as cards over it, no sidebar navigation eating
    the canvas. Switch with
    `npm run frame -- canvas` (the header becomes `ShellView`'s; the screen fills `CanvasLayout`'s
    canvas, `#overlay` and `#panel`), then follow `canvas.md` next to this file (maps and data
    layers included);
  - a centred single task (sign-in, a form) → `AuthLayout` or a narrow page.
  Say which one and why. A different skeleton is a new layout (`npm run new -- layout …`).
- **Layout** — a one-line concept and an ASCII wireframe; say what is left-aligned and what is
  centered, and how it collapses on mobile.
- **Pieces and layers** — list every piece and its layer (`AGENTS.md` > Layer map):
  - Nuxt UI first (`U*`): pick from the board's Catalogue tab (`src/design-system/catalogue/`,
    type-checked examples to copy), then the `nuxt-ui` MCP for anything else, never from memory;
  - `src/components/` only for what Nuxt UI lacks (a logo, an illustration);
  - `src/patterns/` for composed blocks (a user menu, a hero) — props in, events out;
  - `src/layouts/` only if the skeleton itself changes;
  - the view wires data (stores, services, router, `import.meta.env`).
  - `src/domain/` for every rule the brief states in words (a threshold, a weighting, a
    ranking): pure functions, each with a property test (`npm run new -- domain <name>`).
  - data from an API: a client on `fetchJson` (`npm run new -- service <name>`), `useLoad` in
    the view, and `PanelState` for loading, error, empty and ready — say what each state says.
    A reload keeps the data on screen (`refreshing`, `stale`): `v-bind` the `panel` of `useLoad`.
  - facts of the product's world (a location, a list of runways) as constants in `src/domain/`,
    written once and imported by services, views and board cases.
- **The one bold thing** — name the single memorable element. Everything else stays quiet.

Then check the plan for defaults that would appear on any similar page and replace them, saying
what changed and why. Common tells of a generated page:

- identical rounded cards for every block, the same shadow under each, gradient washes as
  decoration;
- an all-caps tracked label above every heading, numbered markers on content that is not a
  sequence, `A · B · C` meta strings, `→` appended to buttons;
- one word of the headline in another color or italic;
- the big-number-small-label-gradient hero, used without a reason;
- fade-and-slide on every section, hover animations on every card.

They are legitimate when the request asks for them; otherwise do not spend freedom on them.

### Never in this project

These are banned outright, whatever the request: the owner has rejected them as the signature
of an LLM-made page. A page here must have an identity, not a template.

- **The tinted card with a colored edge**: one element (card, panel, callout, step, alert box)
  with a pale tint of a color as its background and a thicker, darker stroke of the same color
  on one side (top or left). Even one of them, alone, is the signature: do not use it in any
  variant (top or left edge, 2–6px, rounded or not, with or without a numbered circle).
- **The three-up card row** built from those cards or from equal cards with a numbered circle,
  a bold title, a muted sentence and a chip ("Next steps", "Features", "How it works").
- **A grid of equal feature cards** of any count as the default answer to "show some items".

Instead, take the form from the product's own world: its logo, its objects, its vocabulary
(a map product: its markers, its zones; a CMS: its pages and their states).
Before building any repeated block, ask what in the subject it could be, and
say in the plan why that form belongs to this product and to no other.

## 3. Build

1. Scaffold each new unit, so it is on the board from the start:
   `npm run new -- component StatCard`, `npm run new -- pattern UserCard`,
   `npm run new -- view ReportsView`.
2. Write the units:
   - `<script setup lang="ts">`, typed props and emits, exported variant types;
   - styles with tokens only (Stylelint and ESLint refuse raw values and palette classes);
   - pure layers never read the router, stores, `window` or `localStorage`: links are plain
     `href`s, actions are `emit`s;
   - SVG art colored with `fill: var(--color-…)` in CSS, so it follows both themes.
3. Show every unit on the board: for a component or pattern, fill its cases file
   (`src/design-system/cases/<layer>/<Name>.ts`, one case per variant and state); the tab
   renders it. A `U*` component used for the first time goes in `ComponentsTab.vue`.
4. Copy: plain, specific words from the user's side. Buttons say what happens ("Open the
   board", not "Get started"). Empty and error states tell the user what to do next. Sentence
   case.
5. Quality floor, without announcing it:
   - responsive down to 360px;
   - visible keyboard focus (`--color-focus-ring`);
   - motion: one orchestrated moment at most, disabled under `prefers-reduced-motion`;
   - readable text in both themes (`contrast.test.ts`);
   - third-party widgets (map controls, chart axes and tooltips, editors) styled with the same
     tokens, in both themes: a white Leaflet zoom control on a dark page reads as unfinished.

## 4. Look, critique, check

- `npm run shot -- <path> --theme light` and `--theme dark` (add `--full` for the whole page and
  the screens of a panel that scrolls; `--help` for the rest):
  the screen at desktop and on a real 390 px phone, in `shots/`. It uses the dev server or
  starts one. Add the board tab's path (`/design-system?tab=patterns`) to see the new units.
- Look at each picture once. Remove one thing that does not earn its place. Fix what reads as
  generic. Shoot again after a layout change, not after every tweak.
- `npm run check` must pass. Report what you built, where it lives on the board, and the token
  changes (if any) so the user can review them.
