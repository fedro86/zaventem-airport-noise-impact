#!/usr/bin/env node
/**
 * `npm run test:ui` — property-based UI test of the production build with Bombadil.
 *
 * Builds the app, serves it with `vite preview`, runs `bombadil browser test` with
 * bombadil/spec.ts against it, stops the server and exits with Bombadil's code
 * (0 no violation, 2 property violated, 1 other error).
 *
 * Usage:
 *   npm run test:ui                      # 2 minutes, headless, stop at the first violation
 *   npm run test:ui -- --time-limit=10m  # any other flag goes to `bombadil browser test`
 *   npm run test:ui -- --no-build        # reuse the current dist/
 *   npm run test:ui -- --headed          # watch the browser explore
 *
 * The trace (with screenshots) lands in bombadil-output/trace.bin:
 *   npx bombadil browser inspect bombadil-output/trace.bin
 *   npx bombadil browser test --reproduce bombadil-output/trace.bin <origin it printed> bombadil/spec.ts
 *
 * Needs Chrome or Chromium; set CHROME to its path if Bombadil does not find it.
 * Bombadil ships binaries for macOS on Apple silicon and Linux (x64, arm64) only.
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { arch, platform } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
/** Local binaries: the same with npm, pnpm, yarn or bun (no npx, which init-project rewrites). */
const bin = (name) => join(ROOT, 'node_modules', '.bin', name)
/** The package manager that runs this script (`<pm> run test:ui`), for the build. */
const agent = (process.env.npm_config_user_agent ?? '').split('/')[0]
const PM = ['npm', 'pnpm', 'yarn', 'bun'].includes(agent) ? agent : 'npm'

const SPEC = 'bombadil/spec.ts'
const OUTPUT = 'bombadil-output/trace.bin'
const SUPPORTED = ['darwin-arm64', 'linux-x64', 'linux-arm64']

// pnpm forwards the `--` of `pnpm run test:ui -- --flag` to the script: drop it.
const args = process.argv.slice(2).filter((arg) => arg !== '--')
const take = (flag) => {
  const i = args.indexOf(flag)
  if (i === -1) return false
  args.splice(i, 1)
  return true
}
const skipBuild = take('--no-build')
const headed = take('--headed')

if (!SUPPORTED.includes(`${platform()}-${arch()}`)) {
  console.error(
    `Bombadil has no binary for ${platform()}-${arch()} (supported: ${SUPPORTED.join(', ')}).\n` +
      'Run it in CI (.github/workflows/check.yml, job "ui") or in a Linux container.',
  )
  process.exit(1)
}

if (!skipBuild) {
  const build = spawnSync(PM, ['run', 'build'], { stdio: 'inherit', cwd: ROOT })
  if (build.status !== 0) process.exit(build.status ?? 1)
}

// The board is dev-only (AGENTS.md > Keep the board in sync): not even its path in the build.
const leaks = readdirSync(join(ROOT, 'dist'), { recursive: true })
  .filter((file) => /\.(js|html|css)$/.test(file))
  .filter((file) =>
    /Design System Board|\/design-system/.test(readFileSync(join(ROOT, 'dist', file), 'utf8')),
  )
if (leaks.length) {
  console.error(
    `\n✖ The /design-system board (or a link to it) is in the production build: ${leaks.join(', ')}.\n` +
      '  Board code stays under src/design-system/; views link to it through BOARD_PATH (src/boardPath.ts).\n',
  )
  process.exit(1)
}

/** Whether something (another preview, an editor's port forward...) already listens there. */
const listening = (port, host) =>
  new Promise((done) => {
    const socket = connect({ port, host })
    socket.once('connect', () => (socket.destroy(), done(true)))
    socket.once('error', () => done(false))
  })

/** A port the OS says is free, for when the preferred one is taken. */
const freePort = () =>
  new Promise((done, fail) => {
    const probe = createServer().once('error', fail)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => done(port))
    })
  })

// Prefer vite preview's usual 4173. If it is taken, Bombadil must not end up testing whatever
// answers there, so take another port (the reproduce command printed below names it).
const PREFERRED = 4173
const taken = (await listening(PREFERRED, '127.0.0.1')) || (await listening(PREFERRED, '::1'))
const PORT = taken ? await freePort() : PREFERRED
if (taken) console.log(`Port ${PREFERRED} is in use: serving the build on ${PORT} instead.`)
const ORIGIN = `http://localhost:${PORT}`

const server = spawn(bin('vite'), ['preview', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdio: ['ignore', 'inherit', 'inherit'],
  detached: true,
})
const stopServer = () => {
  try {
    process.kill(-server.pid, 'SIGTERM')
  } catch {
    // already gone
  }
}
process.on('SIGINT', () => {
  stopServer()
  process.exit(130)
})

async function waitForServer(timeoutMs = 30_000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (server.exitCode !== null) throw new Error('vite preview exited before serving the app')
    try {
      const res = await fetch(ORIGIN)
      if (res.ok) return
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`vite preview did not answer on ${ORIGIN} within ${timeoutMs / 1000}s`)
}

let code = 1
try {
  await waitForServer()
  mkdirSync(join(ROOT, 'bombadil-output'), { recursive: true })
  const hasTimeLimit = args.some((a) => a.startsWith('--time-limit'))
  const bombadilArgs = [
    'browser',
    'test',
    ...(headed ? [] : ['--headless']),
    ...(hasTimeLimit ? [] : ['--time-limit=2m']),
    '--exit-on-violation',
    `--output-path=${OUTPUT}`,
    '--output-path-overwrite',
    ...args,
    ORIGIN,
    SPEC,
  ]
  const run = spawnSync(bin('bombadil'), bombadilArgs, { stdio: 'inherit', cwd: ROOT })
  code = run.status ?? 1
  if (code === 2) {
    console.error(
      `\nA property was violated. Inspect the trace: npx bombadil browser inspect ${OUTPUT}`,
    )
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
} finally {
  stopServer()
}
process.exit(code)
