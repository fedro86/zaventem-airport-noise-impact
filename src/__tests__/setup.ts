/**
 * Vitest setup, for every test file (vitest.config.ts > setupFiles).
 *
 * 1. Tests never reach the network (AGENTS.md > Tests). Real `fetch`, `XMLHttpRequest`,
 *    `WebSocket`, `EventSource`, `navigator.sendBeacon` and Node's `http`/`https` requests throw.
 *    A test that needs a response stubs it: `vi.stubGlobal('fetch', vi.fn(...))`;
 *    `vi.unstubAllGlobals()` brings this guard back, not the real network.
 * 2. Icons: the build bundles the `i-lucide-*` icons it finds (vite.config.ts > icon), but tests
 *    run without that bundle, so Nuxt UI's `UIcon` would download each icon from the Iconify
 *    API. Registering the whole Lucide set from the local `@iconify-json/lucide` package keeps
 *    them offline. Add other collections here if you use them.
 */
import http from 'node:http'
import https from 'node:https'
import { addCollection } from '@iconify/vue'
import lucide from '@iconify-json/lucide/icons.json'

addCollection(lucide)

// ── 1. No network ──────────────────────────────────────────────────────────

function networkError(api: string, target: unknown): Error {
  return new Error(
    `Tests must not reach the network (AGENTS.md > Tests): ${api}(${describe(target)}). ` +
      "Stub it in the test, e.g. vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(...))).",
  )
}

function refuse(api: string, target: unknown): never {
  throw networkError(api, target)
}

function describe(target: unknown): string {
  if (typeof target === 'string') return target
  if (target instanceof URL) return target.href
  if (target && typeof target === 'object' && 'url' in target) return String(target.url)
  return '…'
}

/** A class that refuses to be constructed, for the browser APIs that open connections. */
function refusingClass(api: string) {
  return class {
    constructor(target?: unknown) {
      refuse(api, target)
    }
  }
}

const browserGuards: Record<string, unknown> = {
  fetch: (input: unknown) => Promise.reject(networkError('fetch', input)),
  WebSocket: refusingClass('new WebSocket'),
  EventSource: refusingClass('new EventSource'),
  XMLHttpRequest: class {
    open(_method: string, url: unknown) {
      refuse('XMLHttpRequest.open', url)
    }
    send() {
      refuse('XMLHttpRequest.send', undefined)
    }
  },
}

// happy-dom copies its window onto globalThis, and `window` keeps its own copies: guard both.
const scopes = new Set<Record<string, unknown>>([globalThis as unknown as Record<string, unknown>])
if (typeof window !== 'undefined') scopes.add(window as unknown as Record<string, unknown>)
for (const scope of scopes) {
  for (const [name, guard] of Object.entries(browserGuards)) {
    scope[name] = guard
  }
}
if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
  navigator.sendBeacon = (url) => refuse('navigator.sendBeacon', url)
}

for (const [name, mod] of [
  ['http', http],
  ['https', https],
] as const) {
  mod.request = ((target: unknown) => refuse(`${name}.request`, target)) as typeof mod.request
  mod.get = ((target: unknown) => refuse(`${name}.get`, target)) as typeof mod.get
}
