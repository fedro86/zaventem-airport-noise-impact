---
name: modify-design
description: Adjust the design system of an almost-a-cms project from a plain-language request ("rounder corners", "the red is too loud", "more air in cards", "darker dark theme"). Changes tokens in src/foundations first, keeps the board in sync and the contrast checks green. Use when the user runs /modify-design or asks to change the look, colors, fonts, spacing or theme of the app.
argument-hint: "<what to change, in your own words>"
---

# /modify-design

Request: $ARGUMENTS

If the request is empty, ask the user what they want to change. That is the only question
to ask before you work.

## Rules

Follow `AGENTS.md`. In short:

- Change **tokens**, not components: `src/foundations/tokens.css` (raw palette, spacing, radii,
  shadows), `typography.css` (fonts, heading weight and tracking, type scale, line height), `fonts.css` (web font imports; add the `@fontsource-variable/*` package as a dependency first), `themes.css` (semantic mapping per theme).
- Components use semantic tokens only. If no semantic token fits, add one in `themes.css`
  (both themes), then use it.
- A new `--color-*` in `themes.css` that is the product's own (a map ramp, a status) shows in
  the Semantic colors' "Product" row on its own. Any other new or renamed token must be added to
  `src/design-system/mocks/foundations.ts`
  (`board-sync.test.ts` fails otherwise).
- Nuxt UI components follow the tokens through `src/foundations/nuxt-ui.css`: change tokens,
  not that mapping. When the request is about one component alone ("only buttons rounder"),
  change its theme in the `ui` option of `vite.config.ts` (Nuxt UI's per-component theming),
  using semantic utilities, never a literal value. Look up the component's theme keys first with
  the `nuxt-ui` MCP server, and Tailwind utilities with `context7` (see `AGENTS.md` > Nuxt UI
  and docs for agents), not from memory.
- Text must stay readable: `src/__tests__/contrast.test.ts` checks the pairs in
  `src/design-system/setup/contrast.ts` (AA) in both themes.

## Steps

1. **Read** the three foundations files and, if a component is named, its `.vue` file.
2. **Choose the path**:
   - Broad visual changes (a new brand color, another font, a whole new palette, overall
     density): suggest the board's Setup page, which derives the shades and shows contrast
     live. Start the dev server in the background (`<exec> vite --open "/design-system?tab=setup"`,
     where `<exec>` is `npx`, `pnpm exec`, `yarn` or `bunx`) and give the link. If the user
     prefers you to do it, go on with the next path.
   - Targeted changes: edit the token values yourself. For a palette color, keep its steps
     coherent: 300 and 400 lighter, 600 darker, same hue. Prefer moving the existing steps over
     adding new ones.
3. **Explain** the change in one or two lines: which tokens, old value to new value.
4. **Verify** with `<pm> run check` (the package manager from `packageManager` in
   `package.json`, or npm). If the contrast test fails, adjust the values and run it again; if
   the request itself can't be met at AA, say so and propose the closest readable option.
5. **Show**: tell the user where to look (`/design-system`, Foundations tab and the tab of any
   component you touched) and summarize `git diff --stat`. Don't commit unless they ask.
