#!/usr/bin/env node
/**
 * One-time project setup after "Use this template" (run by the /init-design skill).
 *
 *   node scripts/init-project.mjs --name my-app [--description "..."] [--pm npm|pnpm|yarn|bun]
 *                                 [--demo strip|keep]
 *
 * --name / --description  set package.json and the <title> in index.html.
 * --demo                  strip (default) removes the template's demo: the files listed in
 *                         scripts/demo.json, the blocks between `@demo:start` and `@demo:end`
 *                         markers (an `@demo:instead <line>` inside a block is kept as <line>)
 *                         and its dependencies; the Home becomes an empty page. keep leaves it.
 * --pm                    switch from npm: rewrites the commands in scripts, docs, the git hook
 *                         and CI, removes package-lock.json and installs with the new manager.
 *
 * Nothing is written until every check passes. Only a project still on npm can switch.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SELF = fileURLToPath(import.meta.url)
const MANAGERS = ['npm', 'pnpm', 'yarn', 'bun']
const LOCKFILES = {
  npm: 'package-lock.json',
  pnpm: 'pnpm-lock.yaml',
  yarn: 'yarn.lock',
  bun: 'bun.lock',
}
/** How each manager runs a binary from node_modules (the npx equivalent). */
const EXEC = { npm: 'npx', pnpm: 'pnpm exec', yarn: 'yarn', bun: 'bunx' }
const INSTALL_HINT = {
  pnpm: 'corepack enable pnpm   (or: npm install -g pnpm)',
  yarn: 'corepack enable yarn   (or: npm install -g yarn)',
  bun: 'see https://bun.sh/docs/installation',
}

function fail(message) {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

const { values: args } = parseArgs({
  options: {
    name: { type: 'string' },
    description: { type: 'string' },
    pm: { type: 'string', default: 'npm' },
    demo: { type: 'string', default: 'strip' },
  },
})

const read = (path) => readFileSync(join(ROOT, path), 'utf8')
const pending = new Map()
const current = (path) => (pending.has(path) ? pending.get(path) : read(path))
const stage = (path, text) => pending.set(path, text)
/** Files and folders removed after writing (the demo). */
const removals = []

// ── Name and description ───────────────────────────────────────────────────
const pkg = JSON.parse(read('package.json'))
if (args.name !== undefined) {
  if (!/^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/.test(args.name)) {
    fail(`"${args.name}" is not a valid package name (lowercase, digits, - . _ ~).`)
  }
  pkg.name = args.name
  const html = read('index.html')
  stage('index.html', html.replace(/<title>[^<]*<\/title>/, `<title>${args.name}</title>`))
}
if (args.description !== undefined) pkg.description = args.description

// ── Demo ───────────────────────────────────────────────────────────────────
if (!['strip', 'keep'].includes(args.demo))
  fail(`--demo must be strip or keep, not "${args.demo}".`)
const DEMO_MANIFEST = 'scripts/demo.json'
const stripping = args.demo === 'strip' && existsSync(join(ROOT, DEMO_MANIFEST))
if (stripping) {
  const demo = JSON.parse(read(DEMO_MANIFEST))
  const appName = args.name ?? pkg.name
  // The listed files, and the machinery itself: nothing to strip twice.
  removals.push(...demo.delete, DEMO_MANIFEST, 'scripts/demo', 'src/__tests__/demo.test.ts')
  const removed = (file) => removals.some((path) => file === path || file.startsWith(`${path}/`))
  for (const [path, source] of Object.entries(demo.replace)) {
    stage(path, read(source).replaceAll('__APP_NAME__', appName))
  }
  for (const dep of demo.dependencies) {
    delete pkg.dependencies?.[dep]
    delete pkg.devDependencies?.[dep]
  }
  // Through a variable: the file goes with the demo, and knip must not look for it afterwards.
  const MARKERS = './demo/markers.mjs'
  const { DEMO_SCOPE, stripDemo } = await import(MARKERS)
  // knip.json lists the demo's entry files (JSON has no comments, so no markers): drop them.
  if (existsSync(join(ROOT, 'knip.json'))) {
    const knip = JSON.parse(current('knip.json'))
    knip.entry = (knip.entry ?? []).filter((entry) => !entry.startsWith('scripts/demo/'))
    stage('knip.json', `${JSON.stringify(knip, null, 2)}\n`)
  }
  const keep = (entry) => DEMO_SCOPE.extensions.test(entry)
  const marked = [...DEMO_SCOPE.files, ...DEMO_SCOPE.dirs.flatMap((dir) => walk(dir, keep))]
  for (const file of marked) {
    if (!existsSync(join(ROOT, file)) || join(ROOT, file) === SELF || removed(file)) {
      continue
    }
    const before = current(file)
    let after
    try {
      after = stripDemo(before, file).replaceAll('__APP_NAME__', appName)
    } catch (error) {
      fail(error.message)
    }
    if (after !== before) stage(file, after)
  }
}

// ── Package manager ────────────────────────────────────────────────────────
const pm = args.pm
if (!MANAGERS.includes(pm)) fail(`Unknown package manager "${pm}" (${MANAGERS.join(', ')}).`)

/** npm commands in docs and scripts, rewritten for the chosen package manager. */
const swap = (text) =>
  pm === 'npm'
    ? text
    : text
        .replace(/(?<![\w-])npm (run|install)\b/g, `${pm} $1`)
        .replace(/(?<![\w-])npx /g, `${EXEC[pm]} `)

let version
if (pm !== 'npm') {
  const others = Object.values(LOCKFILES).filter(
    (f) => f !== LOCKFILES.npm && existsSync(join(ROOT, f)),
  )
  if (others.length)
    fail(`This project already uses another package manager (${others.join(', ')}).`)

  const probe = spawnSync(pm, ['--version'], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
  })
  if (probe.status !== 0) fail(`${pm} is not installed. Install it first:\n  ${INSTALL_HINT[pm]}`)
  version = probe.stdout.trim()

  // package.json scripts and the git hook
  for (const [key, script] of Object.entries(pkg.scripts)) pkg.scripts[key] = swap(script)
  for (const [hook, script] of Object.entries(pkg['simple-git-hooks'] ?? {})) {
    pkg['simple-git-hooks'][hook] = swap(script)
  }
  pkg.packageManager = `${pm}@${version}`

  // Docs, scaffolder and source comments
  const textFiles = ['AGENTS.md', 'README.md', ...walk('scripts'), ...walk('src')].filter(
    (f) => existsSync(join(ROOT, f)) && join(ROOT, f) !== SELF,
  )
  for (const file of textFiles) {
    const before = current(file)
    const after = swap(before)
    if (after !== before) stage(file, after)
  }

  stage('.github/workflows/check.yml', workflow(pm))
  if (pm === 'yarn' && !version.startsWith('1.')) stage('.yarnrc.yml', 'nodeLinker: node-modules\n')
  // pnpm blocks dependency build scripts (and pnpm 11+ fails the install on any it was not told
  // about). None is needed: the project's `prepare` script installs the git hook, and vue-demi's
  // postinstall only switches between Vue 2 and 3 (its default is Vue 3).
  // shamefullyHoist gives npm's flat node_modules: vue-tsc type-checks Nuxt UI's .vue sources
  // through ./node_modules/@nuxt/ui (components.d.ts), and their imports (reka-ui, @vueuse/core,
  // @tanstack/vue-table, ...) must resolve from there, or props silently lose their types.
  if (pm === 'pnpm') {
    const major = Number(version.split('.')[0])
    const denied = ['simple-git-hooks', 'vue-demi']
    const builds =
      major >= 11
        ? `allowBuilds:\n${denied.map((d) => `  ${d}: false\n`).join('')}`
        : `ignoredBuiltDependencies:\n${denied.map((d) => `  - ${d}\n`).join('')}`
    stage('pnpm-workspace.yaml', `${builds}shamefullyHoist: true\n`)
    if (major < 10) stage('.npmrc', 'shamefully-hoist=true\n')
  }
}

stage('package.json', `${JSON.stringify(pkg, null, 2)}\n`)

// ── Write ──────────────────────────────────────────────────────────────────
for (const [path, text] of pending) writeFileSync(join(ROOT, path), text)
console.log(`Updated ${pending.size} files:`)
for (const path of pending.keys()) console.log(`  ${path}`)
for (const path of removals) rmSync(join(ROOT, path), { recursive: true, force: true })
if (removals.length) {
  console.log(`Removed the demo (${removals.length} files and folders):`)
  for (const path of removals) console.log(`  ${path}`)
}

if (pm === 'npm' && stripping) {
  // Brings package-lock.json in line with the dependencies the demo no longer needs.
  console.log('\nUpdating package-lock.json…')
  const install = spawnSync('npm', ['install'], {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (install.status !== 0) fail('npm install failed: fix the error above, then run it again.')
}

if (pm !== 'npm') {
  rmSync(join(ROOT, LOCKFILES.npm), { force: true })
  rmSync(join(ROOT, 'node_modules'), { recursive: true, force: true })
  console.log(`\nInstalling with ${pm}@${version}…`)
  const install = spawnSync(pm, ['install'], {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (install.status !== 0) fail(`${pm} install failed: fix the error above, then run it again.`)
}

// Longer commands can push lines past the print width: let Prettier reflow what changed.
const formattable = [...pending.keys()].filter(
  (p) => /\.(mjs|ts|vue|json|ya?ml)$/.test(p) && existsSync(join(ROOT, p)),
)
const [bin, ...pre] = EXEC[pm].split(' ')
const format = spawnSync(bin, [...pre, 'prettier', '--write', ...formattable], {
  cwd: ROOT,
  stdio: 'ignore',
  shell: process.platform === 'win32',
})
if (format.status !== 0)
  console.warn(`Prettier failed; run \`${pm} run format\` before committing.`)

console.log(`\n✔ Done. Next: ${pm} run check`)

// ── Helpers ────────────────────────────────────────────────────────────────
function walk(dir, keep = (entry) => /\.(md|mdc|mjs|ts|vue)$/.test(entry)) {
  const abs = join(ROOT, dir)
  if (!existsSync(abs)) return []
  return readdirSync(abs).flatMap((entry) => {
    const path = join(abs, entry)
    const rel = relative(ROOT, path).split('\\').join('/')
    if (statSync(path).isDirectory())
      return /(^|\/)(node_modules|\.claude\/worktrees)$/.test(rel) ? [] : walk(rel, keep)
    return keep(entry) ? [relative(ROOT, path).split('\\').join('/')] : []
  })
}

/**
 * The CI workflow for `manager`, derived from the real .github/workflows/check.yml (not from a
 * copy kept here, which silently dropped every job added later, such as Bombadil's `ui`):
 * the manager's setup step after each checkout, its cache and install, and every npm/npx
 * command swapped.
 */
function workflow(manager) {
  const setup = {
    npm: [],
    pnpm: ['      - uses: pnpm/action-setup@v4'],
    yarn: ['      - run: corepack enable'],
    bun: ['      - uses: oven-sh/setup-bun@v2'],
  }[manager]
  const install = {
    npm: 'npm ci',
    pnpm: 'pnpm install --frozen-lockfile',
    yarn: version?.startsWith('1.') ? 'yarn install --frozen-lockfile' : 'yarn install --immutable',
    bun: 'bun install --frozen-lockfile',
  }[manager]
  const lines = []
  for (const line of current('.github/workflows/check.yml').split('\n')) {
    if (/^\s+cache: npm$/.test(line)) {
      if (manager !== 'bun') lines.push(line.replace('npm', manager))
      continue
    }
    lines.push(line.replace(/(- run: )npm ci$/, `$1${install}`))
    if (/^\s+- uses: actions\/checkout@/.test(line)) lines.push(...setup)
  }
  return swap(lines.join('\n'))
}
