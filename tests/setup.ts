import { beforeEach, vi } from 'vitest'
import { _api as iconifyApi } from '@iconify/vue'

const offline = async (input: unknown): Promise<Response> => {
  throw new Error(`Live network is disabled in tests (tried ${String(input)})`)
}

// Iconify captures `fetch` when it loads (to download icons that are not bundled);
// point it at the offline stub so rendering components never reaches the network.
iconifyApi.setFetch(offline as typeof fetch)

/**
 * Tests must never reach the live network. Every test starts with a fetch that
 * fails loudly; tests that need responses stub their own fetch.
 */
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(offline))
})
