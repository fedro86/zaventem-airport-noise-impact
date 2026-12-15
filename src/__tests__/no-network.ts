/**
 * Vitest setup (vitest.config.ts > setupFiles): tests never reach the live network.
 * Every test starts with a fetch that refuses any request; a test that needs answers stubs
 * fetch itself (vi.stubGlobal) or injects `fetchImpl` into the service.
 */
import { beforeEach, vi } from 'vitest'

export function refuseNetwork(input: string | URL | Request): Promise<Response> {
  const url = input instanceof Request ? input.url : String(input)
  return Promise.reject(new Error(`Network access is disabled in tests (${url}). Mock fetch.`))
}

function block() {
  vi.stubGlobal('fetch', refuseNetwork)
  if (typeof window !== 'undefined') window.fetch = refuseNetwork as typeof fetch
}

block()
beforeEach(block)
