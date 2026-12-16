import { afterEach, beforeEach, vi } from 'vitest'

// Tests must never reach the network: any fetch that a test did not mock fails loudly.
beforeEach(() => {
  const blocked = vi.fn(async (input: unknown) => {
    throw new Error(`Unexpected network call in test: ${String(input)}`)
  })
  vi.stubGlobal('fetch', blocked)
  if (typeof window !== 'undefined') window.fetch = blocked
  // happy-dom must not load external resources (fonts, tiles, scripts) either.
  if (typeof window !== 'undefined' && 'happyDOM' in window) {
    const settings = (window as unknown as { happyDOM: { settings: Record<string, any> } }).happyDOM.settings
    settings.disableJavaScriptFileLoading = true
    settings.disableCSSFileLoading = true
    settings.disableIframePageLoading = true
  }
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
