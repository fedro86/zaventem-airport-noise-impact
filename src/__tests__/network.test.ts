// @vitest-environment happy-dom
/**
 * Guard: tests never reach the network (AGENTS.md > Tests). src/__tests__/setup.ts replaces the
 * network APIs for every test file; this checks that each of them refuses, and that a stub still
 * works and gives the guard back when it is removed.
 */
import http from 'node:http'
import { afterEach, describe, expect, it, vi } from 'vitest'

const REFUSED = /Tests must not reach the network/

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('network guard', () => {
  it('refuses fetch, with the URL and the fix in the message', async () => {
    await expect(fetch('https://example.com/api')).rejects.toThrow(REFUSED)
    await expect(window.fetch('https://example.com/api')).rejects.toThrow(/example\.com\/api/)
  })

  it('refuses XMLHttpRequest, WebSocket, EventSource and sendBeacon', () => {
    const xhr = new XMLHttpRequest()
    expect(() => xhr.open('GET', 'https://example.com')).toThrow(REFUSED)
    expect(() => new WebSocket('wss://example.com')).toThrow(REFUSED)
    expect(() => new EventSource('https://example.com/stream')).toThrow(REFUSED)
    expect(() => navigator.sendBeacon('https://example.com/beacon')).toThrow(REFUSED)
  })

  it("refuses Node's http requests", () => {
    expect(() => http.get('http://example.com')).toThrow(REFUSED)
  })

  it('lets a test stub fetch, then guards again', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"ok":true}')))
    await expect((await fetch('https://example.com')).json()).resolves.toEqual({ ok: true })
    vi.unstubAllGlobals()
    await expect(fetch('https://example.com')).rejects.toThrow(REFUSED)
  })
})
