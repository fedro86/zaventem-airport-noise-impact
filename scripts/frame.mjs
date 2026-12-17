#!/usr/bin/env node
/**
 * Switches the app's frame (AGENTS.md > Pick the frame first):
 *
 *   npm run frame -- canvas   one working surface: ShellView on CanvasLayout, a slim header
 *   npm run frame -- shell    several screens: ShellView on AppShellLayout, sidebar + navbar
 *
 * Rewrites src/views/ShellView.vue from scripts/frames/<frame>/ShellView.vue and the ShellView
 * line of the board (src/design-system/mocks/views.ts), keeping the brand and the `sections`
 * entries (the screens added with `npm run new -- view`). Child screens and routes are not
 * touched.
 * Refuses a ShellView that still holds the template's demo (`@demo` markers): run
 * `node scripts/init-project.mjs` first.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const FRAMES = ['shell', 'canvas']

export const FRAME_DESCRIPTIONS = {
  shell:
    'Parent route of every screen: AppShellLayout + AppNav + theme toggle, wired to the router.',
  canvas:
    'Parent route of every screen: CanvasLayout header (brand, AppNav from two screens up, theme toggle); each screen renders its own CanvasLayout.',
}

const BRAND = /<span class="shell__brand">([^<]*)<\/span>/
const SECTIONS_START = /^const sections = \[$/m
const SECTIONS_END = /^ *\/\/ @scaffold:nav\b.*$/m
const SHELL_DESCRIPTION = /(name: 'ShellView',\s*\n\s*description:\s*)(['"`])(?:(?!\2)[^\\]|\\.)*\2/

/** Which frame a ShellView source is on, or null if it is neither. */
export function frameOf(text) {
  if (text.includes('<AppShellLayout')) return 'shell'
  if (text.includes('<CanvasLayout')) return 'canvas'
  return null
}

function sectionsOf(text, where) {
  const start = SECTIONS_START.exec(text)
  const end = SECTIONS_END.exec(text)
  if (!start || !end || end.index < start.index)
    throw new Error(
      `${where}: no \`const sections = [\` ... \`// @scaffold:nav\` block; restore it to switch frame.`,
    )
  return { from: start.index + start[0].length + 1, to: end.index }
}

/**
 * Returns `frameText` (a scripts/frames/<frame>/ShellView.vue source) carrying the brand and the
 * `sections` entries of `currentText` (the project's ShellView). Throws with the fix on anything it can't
 * carry over.
 */
export function applyFrame(currentText, frameText) {
  if (currentText.includes('@demo:'))
    throw new Error(
      'ShellView still holds the template demo (@demo markers): run `node scripts/init-project.mjs` first, or switch by hand.',
    )
  const brand = BRAND.exec(currentText)
  if (!brand)
    throw new Error(
      'ShellView: no `<span class="shell__brand">…</span>` to carry over; restore it to switch frame.',
    )
  const current = sectionsOf(currentText, 'ShellView')
  const target = sectionsOf(frameText, 'frame')
  const entries = currentText.slice(current.from, current.to)
  const text = frameText.slice(0, target.from) + entries + frameText.slice(target.to)
  return text.replace('__BRAND__', () => brand[1])
}

/** Sets the ShellView description in src/design-system/mocks/views.ts. */
export function describeFrame(mocksText, frame) {
  if (!SHELL_DESCRIPTION.test(mocksText))
    throw new Error("mocks/views.ts: no `name: 'ShellView', description: '…'` entry to update.")
  return mocksText.replace(
    SHELL_DESCRIPTION,
    (_, head) => `${head}${JSON.stringify(FRAME_DESCRIPTIONS[frame]).replaceAll('"', "'")}`,
  )
}

function main() {
  const frame = process.argv[2]
  const fail = (message) => {
    console.error(`\n✖ ${message}\n`)
    process.exit(1)
  }
  if (!FRAMES.includes(frame)) fail(`Usage: npm run frame -- <${FRAMES.join('|')}>`)

  const shellPath = join(ROOT, 'src/views/ShellView.vue')
  const mocksPath = join(ROOT, 'src/design-system/mocks/views.ts')
  const current = readFileSync(shellPath, 'utf8')
  if (frameOf(current) === frame) {
    console.log(`ShellView is already on the "${frame}" frame.`)
    return
  }
  let shell, mocks
  try {
    shell = applyFrame(
      current,
      readFileSync(join(ROOT, `scripts/frames/${frame}/ShellView.vue`), 'utf8'),
    )
    mocks = describeFrame(readFileSync(mocksPath, 'utf8'), frame)
  } catch (error) {
    fail(error.message)
  }
  writeFileSync(shellPath, shell)
  writeFileSync(mocksPath, mocks)
  // node_modules/.bin works under every package manager (npx is npm's).
  spawnSync(join(ROOT, 'node_modules/.bin/prettier'), ['--write', shellPath, mocksPath], {
    cwd: ROOT,
    stdio: 'ignore',
  })

  console.log(`ShellView is now on the "${frame}" frame.`)
  if (frame === 'canvas')
    console.log(
      "Each screen renders its own CanvasLayout (canvas, #overlay, #panel; no #header): the header is ShellView's.",
    )
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main()
