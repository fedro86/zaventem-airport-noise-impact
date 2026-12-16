---
name: init-design
description: One-time setup of a project created from the almost-a-cms template. Asks only for the package manager, the project name and whether to keep the demo in the terminal, prepares the project, then opens the board's Setup page where the user picks fonts, colors, scale, radius, density and shadows visually. Use when the user runs /init-design or asks to set up or start the design of a new project from this template.
disable-model-invocation: true
---

# /init-design

Goal: get from "Use this template" to a project with its own foundations. The terminal asks only
what the page can't. **Every visual choice (colors, fonts, sizes, radius, density, shadows) is
made in the Setup page, never in the terminal.** Don't ask about them, don't suggest values.

## 1. Look

- Read `package.json`. If `name` is no longer `almost-a-cms`, or a lockfile other than
  `package-lock.json` exists, the project was already initialized: skip to step 4 and tell the
  user you are only opening the Setup page.
- Note the folder name of the repository: it is the default project name.

## 2. Ask (the only terminal questions)

Ask all three in one AskUserQuestion call:

1. **Package manager**: npm (Recommended, already set up), pnpm, yarn, bun.
2. **Project name**: the folder name, as a lowercase package name (Recommended), or keep
   `almost-a-cms`. The user can type another one under "Other".
3. **Template demo**: remove it (Recommended: the project starts with the shell, an empty Home,
   the layouts and the base patterns) or keep it (the small demo CMS: dashboard, settings,
   logo, user menu, Pinia store; useful to study the system, to be deleted by hand later).

The stack is fixed and not asked: Vue 3, Vite, TypeScript, Nuxt UI v4 on Tailwind CSS v4.

## 3. Prepare

Run, with the answers:

```sh
node scripts/init-project.mjs --name <name> --pm <pm> --demo <strip|keep>
```

- With `--demo strip` (the default) it removes the demo files listed in `scripts/demo.json` and
  the blocks marked `@demo:start` / `@demo:end`, uninstalls Pinia and puts an empty Home in
  place (AGENTS.md > The template's demo).
- It sets `package.json` name and the page `<title>`. For pnpm, yarn or bun it rewrites the
  commands in scripts, docs, the git hook and CI, removes `package-lock.json` and installs.
- If it says the package manager is not installed, show the user its install hint and stop.
- For npm, if `node_modules/` is missing, run `npm install`.
- Node must match `.nvmrc` (dependency-cruiser refuses Node 25). If `node -v` is 25, tell the user.

## 4. Open the Setup page

Start the dev server in the background, opening the page directly:

| pm   | command |
| ---- | ------- |
| npm  | `npx vite --open "/design-system?tab=setup"` |
| pnpm | `pnpm exec vite --open "/design-system?tab=setup"` |
| yarn | `yarn vite --open "/design-system?tab=setup"` |
| bun  | `bunx vite --open "/design-system?tab=setup"` |

Read the URL it prints (the port may not be 5173) and give the user the full link to
`/design-system?tab=setup`. Tell them, in two or three lines:

- choose the foundations on the left, the Nuxt UI components on the right update live in both
  themes;
- the contrast table must stay all "pass", or `check` fails;
- press **Save**, then come back here and say they are done.

Then end your turn and wait. Don't poll the files.

## 5. When the user says they are done

1. Run `<pm> run check`.
2. If the contrast test fails, name the failing pairs and the ratio, and suggest the fix in the
   Setup page (or offer `/modify-design`). Don't change the palette on your own.
3. Show `git status --short` and `git diff --stat`, summarize what changed in
   `src/foundations/`, and offer to commit. Commit only if they say yes. Leave the dev server
   running unless they ask you to stop it.
4. Tell the user that Claude Code asks to approve the project's MCP servers
   (`nuxt-ui`, `context7`) the next time it starts in this folder, and that a restart is needed
   for this session to use them. Context7 works without a key; for higher limits they can get a
   free key at https://context7.com/dashboard and run `<pm> run context7:key` **in their own
   terminal** (hidden input, stored in their local Claude Code config, never in the repo). Never
   ask them to paste the key into this chat.
5. Point them to the board's **Catalogue** tab (`/design-system?tab=catalogue`): everything
   Nuxt UI offers, now in their colors and fonts, with composed samples, to see what the system
   can do. Mention `/modify-design` for later adjustments, `/design-ui` for new screens and
   `<pm> run new -- <kind> <Name>` for new pieces.
