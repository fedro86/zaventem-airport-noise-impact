#!/usr/bin/env node
/**
 * Claude Code PostToolUse hook (see .claude/settings.json).
 *
 * After an agent edits a file under src/, run the fast architectural checks and feed any
 * violation straight back to the agent (exit code 2 => stderr is shown to the model), so it
 * fixes the problem while it is still working instead of at commit time.
 *
 *   - dependency-cruiser (layers, purity, dev-only board)  — whole src/, it is fast
 *   - ESLint on the edited file
 *   - Stylelint on the edited file (.vue / .css)
 *
 * By hand: `node scripts/agent-check.mjs src/path/File.vue` checks that file and exits (the hook
 * reads the edit from stdin instead).
 */
import { spawnSync } from 'node:child_process'
import { relative, resolve } from 'node:path'

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()

const byHand = process.argv.length > 2 || process.stdin.isTTY
let filePath = process.argv[2]
if (!byHand) {
  let input = ''
  for await (const chunk of process.stdin) input += chunk
  try {
    filePath = JSON.parse(input)?.tool_input?.file_path
  } catch {
    process.exit(0)
  }
}
if (!filePath) {
  if (byHand)
    console.error('agent-check: name a file, e.g. node scripts/agent-check.mjs src/App.vue')
  process.exit(byHand ? 1 : 0)
}

const rel = relative(root, resolve(root, filePath))
if (!rel.startsWith('src/')) process.exit(0)

const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: 'utf8' })
const failures = []

const boundaries = run('npx', ['depcruise', 'src', '--config', '.dependency-cruiser.cjs'])
if (boundaries.status !== 0) {
  const out = `${boundaries.stdout}${boundaries.stderr}`
  if (/node version .* is not supported/i.test(out)) {
    // Environment problem, not the agent's fault: warn the user, don't block the agent.
    console.error(
      '[agent-check] dependency-cruiser skipped: unsupported Node version (see .nvmrc).',
    )
  } else {
    failures.push(`dependency-cruiser (layer boundaries):\n${out}`)
  }
}

if (/\.(ts|vue)$/.test(rel)) {
  const eslint = run('npx', ['eslint', '--max-warnings=0', rel])
  if (eslint.status !== 0) failures.push(`ESLint:\n${eslint.stdout}${eslint.stderr}`)
}

if (/\.(css|vue)$/.test(rel)) {
  const stylelint = run('npx', ['stylelint', '--max-warnings=0', rel])
  if (stylelint.status !== 0)
    failures.push(`Stylelint (tokens only):\n${stylelint.stdout}${stylelint.stderr}`)
}

if (!failures.length && byHand) console.log(`✔ agent-check: ${rel} passes.`)
if (failures.length) {
  console.error(
    `Architecture check failed after editing ${rel}. Fix these before continuing ` +
      `(rules: AGENTS.md):\n\n${failures.join('\n\n')}`,
  )
  process.exit(2)
}
