#!/usr/bin/env node
/**
 * `npm run shot` — screenshots of the app at desktop and phone width, for looking at a screen
 * you changed (AGENTS.md > Read only what the task needs). `npm run shot -- --help` prints the
 * usage below: no need to read this file.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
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

/** On a phone, what floats over the canvas may hide this much of it, no more. */
const MAX_COVER_PCT = 10

const USAGE = `npm run shot -- [path…] [options]   screenshots in shots/<page>-desktop|phone.png

  npm run shot                                    / at desktop (1440×900) and phone (390×844)
  npm run shot -- '/?sample=1' /settings          several pages, query included
  npm run shot -- '/design-system?tab=patterns'   the board's tab with your new units
  npm run shot -- / --url http://localhost:4173   a server you started (vite preview, ...)

Options:
  --full           the whole page, not only the first screen. When the page itself does not
                   scroll but a panel inside it does (CanvasLayout's #panel, the phone's stacked
                   layout), one more picture per screen of that panel: <page>-phone-2.png, -3...
  --theme <t>      light | dark: the system preference the app sees on a first visit. No effect
                   when the app forces a theme of its own.
  --wait <ms>      after load and fonts, before the picture (default 1000; raise it for tiles).
  --url <origin>   shoot that server instead.
  --check          no pictures: fail if, on the phone, what floats over CanvasLayout's canvas
                   (#overlay, floating cards) covers more than ${MAX_COVER_PCT}% of it.
                   \`npm run done\` runs it on /.

The phone is a real 390 px viewport (device emulation, touch), not a resized window. Uses this
project's dev server on 5173 when it runs, otherwise starts its own and stops it afterwards.
Needs Chrome or Chromium (set CHROME to its path if it is not found).`

// pnpm forwards the `--` of `pnpm run shot -- ...` to the script: drop it.
const args = process.argv.slice(2).filter((arg) => arg !== '--')
if (args.includes('--help') || args.includes('-h')) {
  console.log(USAGE)
  process.exit(0)
}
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
const check = flag('--check')
const theme = option('--theme')
const wait = Number(option('--wait') ?? 1000)
const givenOrigin = option('--url')
if (theme && !['light', 'dark'].includes(theme)) fail('--theme must be light or dark.')
const unknown = args.find((arg) => arg.startsWith('--'))
if (unknown) fail(`unknown option ${unknown} (npm run shot -- --help).`)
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

/** Scrolls the largest panel that scrolls on its own to `page` (0 first); how many pages it has. */
const PANEL_PAGE = (page) => `(() => {
  const scrolls = (e) => /auto|scroll/.test(getComputedStyle(e).overflowY) &&
    e.scrollHeight - e.clientHeight > 8 && e.clientHeight > 80
  const panel = [...document.querySelectorAll('*')].filter(scrolls)
    .sort((a, b) => (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight))[0]
  if (!panel) return 1
  const step = Math.round(panel.clientHeight * 0.9)
  panel.scrollTop = ${page} * step
  return 1 + Math.ceil((panel.scrollHeight - panel.clientHeight) / step)
})()`
const MAX_PANEL_PAGES = 5

/**
 * The share of CanvasLayout's canvas, as seen on the first screen, hidden by painted boxes
 * floating over it (the overlay's cards and legends, floating panel cards): the outermost boxes
 * with a background, a border or a shadow, clipped to the canvas. null when there is no canvas.
 */
const COVERAGE = `(() => {
  // The innermost canvas: in the canvas frame ShellView is a CanvasLayout around the screen's.
  const canvases = [...document.querySelectorAll('.canvas-layout__canvas')].filter(
    (e) => !e.querySelector('.canvas-layout__canvas'))
  const painted = (e) => {
    const s = getComputedStyle(e)
    if (s.visibility === 'hidden' || Number(s.opacity) === 0) return false
    const bg = s.backgroundColor.match(/[\\d.]+/g)
    return (bg && bg.length === 4 ? Number(bg[3]) > 0 : bg && s.backgroundColor !== 'transparent') ||
      s.backgroundImage !== 'none' || s.boxShadow !== 'none' || parseFloat(s.borderTopWidth) > 0
  }
  let worst = null
  for (const canvas of canvases) {
    // The canvas as seen on the first screen.
    const r = canvas.getBoundingClientRect()
    const c = { left: Math.max(r.left, 0), top: Math.max(r.top, 0),
      right: Math.min(r.right, innerWidth), bottom: Math.min(r.bottom, innerHeight) }
    const area = (c.right - c.left) * (c.bottom - c.top)
    if (c.right <= c.left || c.bottom <= c.top) continue
    let hidden = 0
    const walk = (e) => {
      for (const child of e.children) {
        if (painted(child)) {
          const b = child.getBoundingClientRect()
          const w = Math.min(b.right, c.right) - Math.max(b.left, c.left)
          const h = Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top)
          if (w > 0 && h > 0) hidden += w * h
        } else walk(child)
      }
    }
    const layout = canvas.closest('.canvas-layout')
    layout.querySelectorAll('.canvas-layout__overlay, .canvas-layout__panel--floating').forEach(
      (root) => root.closest('.canvas-layout') === layout && walk(root))
    const share = Math.round((100 * Math.min(hidden, area)) / area)
    worst = Math.max(worst ?? 0, share)
  }
  return worst
})()`

/** The pictures of one page at one viewport: the first screen, or the whole page with --full. */
async function shoot(browser, url, viewport) {
  const { send, once } = browser
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const capture = async (params = {}) =>
    Buffer.from(
      (await send('Page.captureScreenshot', { format: 'png', ...params }, sessionId)).data,
      'base64',
    )
  const evaluate = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true }, sessionId)).result.value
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
    const cover = viewport.mobile ? await evaluate(COVERAGE) : null
    if (check) return { pictures: [], cover }
    if (!full) return { pictures: [await capture()], cover }
    const { cssContentSize } = await send('Page.getLayoutMetrics', {}, sessionId)
    const height = Math.ceil(cssContentSize.height)
    if (height > viewport.height + 1) {
      const clip = { x: 0, y: 0, width: viewport.width, height, scale: 1 }
      return { pictures: [await capture({ clip, captureBeyondViewport: true })], cover }
    }
    // The page fits the screen but a panel inside it scrolls: one picture per screen of it.
    const pictures = [await capture()]
    const pages = Math.min(await evaluate(PANEL_PAGE(0)), MAX_PANEL_PAGES)
    for (let page = 1; page < pages; page++) {
      await evaluate(PANEL_PAGE(page))
      await new Promise((done) => setTimeout(done, 300))
      pictures.push(await capture())
    }
    return { pictures, cover }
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
if (!chromePath && check) {
  console.log('! shot --check skipped: Chrome or Chromium not found (set CHROME to its path).')
  process.exit(0)
}
if (!chromePath) fail('Chrome or Chromium not found: set CHROME to its path.')
const { origin, stop } = await appOrigin()
let browser
try {
  browser = await launchChrome(chromePath)
  mkdirSync(OUT, { recursive: true })
  const written = []
  const covered = []
  for (const page of pages) {
    const url = `${origin}${page.startsWith('/') ? '' : '/'}${page}`
    for (const viewport of VIEWPORTS.filter((v) => !check || v.mobile)) {
      const { pictures, cover } = await shoot(browser, url, viewport)
      if (cover !== null && cover > MAX_COVER_PCT) covered.push(`${page}: ${cover}%`)
      if (check) continue
      // Panel pages from an earlier shot of this page would pass for this one's.
      for (const stale of readdirSync(OUT)) {
        if (stale.startsWith(`${slug(page)}-${viewport.name}-`)) rmSync(join(OUT, stale))
      }
      pictures.forEach((picture, index) => {
        const file = join(OUT, `${slug(page)}-${viewport.name}${index ? `-${index + 1}` : ''}.png`)
        writeFileSync(file, picture)
        written.push(file)
      })
    }
  }
  if (covered.length) {
    console.error(
      `\n✖ shot: on a 390 px phone, what floats over the canvas hides too much of it ` +
        `(${covered.join(', ')}; at most ${MAX_COVER_PCT}%). There, keep the overlay to a line ` +
        `or a button: a legend or a card opens from a button (UPopover), the rest follows below ` +
        `the canvas in #panel (.claude/skills/design-ui/canvas.md > On a phone).\n`,
    )
    process.exitCode = 1
  }
  if (check) {
    if (!covered.length) console.log(`✔ shot --check: the canvas stays visible on a phone.`)
  } else {
    console.log(`✔ shot ${origin}:\n${written.map((file) => `  ${file}`).join('\n')}`)
    console.log(
      'Look at each picture once; shoot again after a layout change, not after every tweak.',
    )
  }
} catch (error) {
  console.error(`\n✖ shot: ${error.message}\n`)
  process.exitCode = 1
} finally {
  await browser?.close()
  stop()
}
