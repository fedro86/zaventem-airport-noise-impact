#!/usr/bin/env node
/**
 * `npm run shot` — screenshots of the app at desktop and phone width, for looking at a screen
 * you changed (AGENTS.md > Read only what the task needs).
 *
 *   npm run shot                                   # / at 1440×900 and 390×844
 *   npm run shot -- /?sample=1 /settings           # several pages
 *   npm run shot -- /design-system?tab=patterns --full --theme dark
 *   npm run shot -- / --url http://localhost:4173  # a server you started (vite preview, ...)
 *
 * Uses this project's dev server on 5173 when it runs, or starts its own and stops it afterwards.
 * The phone is a real 390 px viewport (device emulation, touch, `mobile`), not a resized window:
 * headless Chrome will not make a window narrower than 500 px. Pictures land in shots/
 * (gitignored) as <page>-desktop.png and <page>-phone.png.
 *
 * Options: --full (whole page, not only the first screen), --theme light|dark (the system
 * preference the app sees on first visit), --wait <ms> after load (default 1000), --url <origin>.
 * Needs Chrome or Chromium; set CHROME to its path if it is not found.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'shots')
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900, mobile: false },
  { name: 'phone', width: 390, height: 844, mobile: true },
]

function fail(message) {
  console.error(`\n✖ shot: ${message}\n`)
  process.exit(1)
}

// pnpm forwards the `--` of `pnpm run shot -- ...` to the script: drop it.
const args = process.argv.slice(2).filter((arg) => arg !== '--')
const option = (flag) => {
  const i = args.indexOf(flag)
  if (i === -1) return undefined
  const [, value] = args.splice(i, 2)
  if (value === undefined) fail(`${flag} needs a value.`)
  return value
}
const flag = (name) => {
  const i = args.indexOf(name)
  if (i !== -1) args.splice(i, 1)
  return i !== -1
}
const full = flag('--full')
const theme = option('--theme')
const wait = Number(option('--wait') ?? 1000)
const givenOrigin = option('--url')
if (theme && !['light', 'dark'].includes(theme)) fail('--theme must be light or dark.')
const unknown = args.find((arg) => arg.startsWith('--'))
if (unknown) fail(`unknown option ${unknown}.`)
const pages = args.length ? args : ['/']

function findChrome() {
  const candidates = [
    process.env.CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ]
  return candidates.find((path) => path && existsSync(path))
}

const answers = async (url) => {
  try {
    return (await fetch(url)).ok
  } catch {
    return false
  }
}

const freePort = () =>
  new Promise((done, reject) => {
    const probe = createServer().once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => done(port))
    })
  })

/** An origin serving the app: --url, the running dev server, or one started here. */
async function appOrigin() {
  if (givenOrigin) {
    if (!(await answers(givenOrigin))) fail(`nothing answers on ${givenOrigin}.`)
    return { origin: givenOrigin.replace(/\/$/, ''), stop: () => {} }
  }
  // Vite serves /@fs/<path> only inside its own project: a dev server of another project on 5173
  // answers 403 and is left alone.
  const ours = (origin) => answers(`${origin}/@fs${ROOT.split('\\').join('/')}/index.html`)
  if (await ours('http://localhost:5173')) {
    return { origin: 'http://localhost:5173', stop: () => {} }
  }
  const port = await freePort()
  const server = spawn(
    join(ROOT, 'node_modules', '.bin', 'vite'),
    ['--port', String(port), '--strictPort'],
    { cwd: ROOT, stdio: 'ignore', detached: true },
  )
  const stop = () => {
    try {
      process.kill(-server.pid, 'SIGTERM')
    } catch {
      // already gone
    }
  }
  const origin = `http://localhost:${port}`
  for (let start = Date.now(); Date.now() - start < 30_000;) {
    if (server.exitCode !== null) {
      fail('the dev server exited at once: is another one running? Pass its origin with --url.')
    }
    if (await ours(origin)) return { origin, stop }
    await new Promise((done) => setTimeout(done, 250))
  }
  stop()
  fail(`the dev server did not answer on ${origin} within 30 s.`)
}

/** A minimal Chrome DevTools Protocol client over the browser's WebSocket. */
async function launchChrome(path) {
  const profile = mkdtempSync(join(tmpdir(), 'shot-'))
  const chrome = spawn(
    path,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  const endpoint = await new Promise((done, reject) => {
    let text = ''
    const timer = setTimeout(() => reject(new Error('Chrome did not start within 15 s')), 15_000)
    chrome.stderr.on('data', (chunk) => {
      text += chunk
      const match = /DevTools listening on (ws:\/\/\S+)/.exec(text)
      if (match) {
        clearTimeout(timer)
        done(match[1])
      }
    })
    chrome.once('exit', () => reject(new Error(`Chrome exited: ${text.slice(-300)}`)))
  })
  const socket = new WebSocket(endpoint)
  await new Promise((done, reject) => {
    socket.onopen = done
    socket.onerror = () => reject(new Error('could not connect to Chrome'))
  })
  let nextId = 0
  const pending = new Map()
  const waiters = []
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id !== undefined) {
      const call = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) call?.reject(new Error(message.error.message))
      else call?.resolve(message.result)
      return
    }
    for (const waiter of waiters.filter((w) => w.matches(message))) {
      waiters.splice(waiters.indexOf(waiter), 1)
      waiter.resolve(message.params)
    }
  }
  const send = (method, params = {}, sessionId) =>
    new Promise((done, reject) => {
      const id = ++nextId
      pending.set(id, { resolve: done, reject })
      socket.send(JSON.stringify({ id, method, params, sessionId }))
    })
  const once = (method, sessionId) =>
    new Promise((done) => {
      waiters.push({
        matches: (m) => m.method === method && m.sessionId === sessionId,
        resolve: done,
      })
    })
  const close = async () => {
    socket.close()
    const exited = new Promise((done) => chrome.once('exit', done))
    chrome.kill()
    await exited
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
  return { send, once, close }
}

async function shoot(browser, url, viewport) {
  const { send, once } = browser
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  try {
    await send('Page.enable', {}, sessionId)
    await send(
      'Emulation.setDeviceMetricsOverride',
      {
        width: viewport.width,
        height: viewport.height,
        deviceScaleFactor: 1,
        mobile: viewport.mobile,
      },
      sessionId,
    )
    await send('Emulation.setTouchEmulationEnabled', { enabled: viewport.mobile }, sessionId)
    if (theme) {
      await send(
        'Emulation.setEmulatedMedia',
        { features: [{ name: 'prefers-color-scheme', value: theme }] },
        sessionId,
      )
    }
    const loaded = once('Page.loadEventFired', sessionId)
    await send('Page.navigate', { url }, sessionId)
    await loaded
    await send(
      'Runtime.evaluate',
      { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true },
      sessionId,
    )
    await new Promise((done) => setTimeout(done, wait))
    let clip
    if (full) {
      const { cssContentSize } = await send('Page.getLayoutMetrics', {}, sessionId)
      clip = {
        x: 0,
        y: 0,
        width: viewport.width,
        height: Math.ceil(cssContentSize.height),
        scale: 1,
      }
    }
    const { data } = await send(
      'Page.captureScreenshot',
      { format: 'png', ...(clip ? { clip, captureBeyondViewport: true } : {}) },
      sessionId,
    )
    return Buffer.from(data, 'base64')
  } finally {
    await send('Target.closeTarget', { targetId })
  }
}

/** "/design-system?tab=patterns" -> "design-system-tab-patterns"; "/" -> "home". */
const slug = (page) =>
  page
    .replace(/^[/#]+/, '')
    .replace(/[^\w-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'home'

const chromePath = findChrome()
if (!chromePath) fail('Chrome or Chromium not found: set CHROME to its path.')
const { origin, stop } = await appOrigin()
let browser
try {
  browser = await launchChrome(chromePath)
  mkdirSync(OUT, { recursive: true })
  const written = []
  for (const page of pages) {
    const url = `${origin}${page.startsWith('/') ? '' : '/'}${page}`
    for (const viewport of VIEWPORTS) {
      const file = join(OUT, `${slug(page)}-${viewport.name}.png`)
      writeFileSync(file, await shoot(browser, url, viewport))
      written.push(file)
    }
  }
  console.log(`✔ shot ${origin}:\n${written.map((file) => `  ${file}`).join('\n')}`)
  console.log(
    'Look at each picture once; shoot again after a layout change, not after every tweak.',
  )
} catch (error) {
  console.error(`\n✖ shot: ${error.message}\n`)
  process.exitCode = 1
} finally {
  await browser?.close()
  stop()
}
