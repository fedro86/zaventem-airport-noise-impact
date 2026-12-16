/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `hash` for a static host without a fallback to index.html (src/router.ts). */
  readonly VITE_ROUTER_HISTORY?: 'hash' | 'path'
}
