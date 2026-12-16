#!/usr/bin/env node
/**
 * Adds your Context7 API key for Claude Code, for this project only, outside the repository.
 * Run it in your own terminal (not inside an agent chat, so the key never enters a transcript):
 *
 *   node scripts/context7-key.mjs            # asks for the key, input hidden
 *   CONTEXT7_API_KEY=... node scripts/context7-key.mjs
 *
 * Why a local entry: .mcp.json declares `context7` without a key (it works, with lower rate
 * limits). Claude Code uses the highest-precedence definition of a server, local > project >
 * user, so a `--scope local` entry with the key replaces the project one for you alone. It is
 * stored in your Claude Code config (~/.claude.json), never in this repository.
 */
import { spawnSync } from 'node:child_process'
import { createInterface } from 'node:readline'

const NAME = 'context7'
const URL = 'https://mcp.context7.com/mcp'

console.log(`
Context7 API key (optional: Context7 works without one, with lower rate limits).
  1. Sign in at https://context7.com/dashboard and create a free API key.
  2. Paste it below. It is stored only in your local Claude Code config for this project.
`)

const key = (process.env.CONTEXT7_API_KEY ?? (await askHidden('Context7 API key: '))).trim()
if (!key) fail('No key given: nothing changed.')
if (!/^[\w.-]{16,200}$/.test(key)) fail('That does not look like an API key: nothing changed.')

const claude = (args, stdio = 'ignore') =>
  spawnSync('claude', args, { stdio, shell: process.platform === 'win32' })

const BY_HAND = `  claude mcp add --scope local --transport http --header "Authorization: Bearer <KEY>" ${NAME} ${URL}`

if (claude(['--version']).status !== 0) {
  fail(`The \`claude\` command was not found. Add the key yourself, from this folder:\n${BY_HAND}`)
}

// Replace an earlier local entry, if any (a missing one is not an error).
claude(['mcp', 'remove', '--scope', 'local', NAME])
const added = claude([
  'mcp',
  'add',
  '--scope',
  'local',
  '--transport',
  'http',
  '--header',
  `Authorization: Bearer ${key}`,
  NAME,
  URL,
])
if (added.status !== 0) {
  fail(
    `\`claude mcp add\` failed. Context7 runs without a key until you add it by hand:\n${BY_HAND}`,
  )
}

console.log(`
✔ Claude Code: ${NAME} now uses your key in this project (local scope).
  Restart Claude Code here, then check with: claude mcp list
  To go back to no key: claude mcp remove --scope local ${NAME}

Cursor: add the key in your global ~/.cursor/mcp.json (never in the project's .cursor/mcp.json),
  under "headers": { "Authorization": "Bearer <KEY>" } for the ${NAME} server.
`)

function fail(message) {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

/** Reads a line without echoing it. */
function askHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    process.stdout.write(question)
    rl._writeToOutput = () => {}
    rl.question('', (answer) => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer)
    })
  })
}
