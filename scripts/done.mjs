#!/usr/bin/env node
/**
 * `npm run done` — the gate before handing work over (AGENTS.md > Where it runs).
 *
 *   1. `check`: format, lint (ESLint, Stylelint, boundaries, unused code), types, tests;
 *   2. `test:ui` for 1 minute: the production build explored by Bombadil (bombadil/spec.ts);
 *   3. `shot --check` on /: on a 390 px phone, what floats over CanvasLayout's canvas hides at
 *      most a tenth of it (skipped without Chrome, and passes when the page has no canvas).
 *
 * Stops at the first failure and says which step failed. Bombadil has binaries for macOS on
 * Apple silicon and Linux only: elsewhere step 2 is skipped with a notice (CI still runs it).
 * Extra flags go to Bombadil: `npm run done -- --time-limit=5m`.
 */
import { spawnSync } from 'node:child_process'
import { arch, platform } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const agent = (process.env.npm_config_user_agent ?? '').split('/')[0]
const PM = ['npm', 'pnpm', 'yarn', 'bun'].includes(agent) ? agent : 'npm'
const SUPPORTED = ['darwin-arm64', 'linux-x64', 'linux-arm64']
const extra = process.argv.slice(2).filter((arg) => arg !== '--')

function step(name, args) {
  console.log(`\n▶ ${name}\n`)
  const run = spawnSync(PM, ['run', ...args], {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (run.status !== 0) {
    console.error(
      `\n✖ done: "${name}" failed. Fix it (the messages above name the rule and the fix), then run done again.\n`,
    )
    process.exit(run.status ?? 1)
  }
}

step('check', ['check'])
if (SUPPORTED.includes(`${platform()}-${arch()}`)) {
  step('test:ui (1 minute)', ['test:ui', '--', '--time-limit=1m', ...extra])
} else {
  console.log(
    `\n! test:ui skipped: Bombadil has no binary for ${platform()}-${arch()}. CI runs it on every PR.`,
  )
}
step('phone layout (shot --check)', ['shot', '--', '/', '--check'])
console.log('\n✔ done: check, the UI exploration and the phone layout pass. Ready to hand over.\n')
