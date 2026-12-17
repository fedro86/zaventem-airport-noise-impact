/**
 * Which Nuxt UI components the project already uses, for the Catalogue tab's "in use" marks.
 * Pure: it gets the sources as `{ path: text }` (the tab reads them with import.meta.glob, see
 * ./projectUsage.ts) and returns, for each `U*` tag (and `useToast` / `useOverlay`), the files
 * that write it.
 */

/** A tag opens with `<U` + an uppercase letter: `<UButton`, `<UFormField>`; not `<UL` or `<Ui`. */
const TAG = /<(U[A-Z][a-z][A-Za-z0-9]*)(?=[\s/>])/g
/** Nuxt UI composables that stand for a component: `useToast()` shows toasts, `useOverlay()` modals. */
const COMPOSABLE = /\b(useToast|useOverlay)\(/g

/** `{ UButton: ['src/patterns/SearchBar.vue', ...] }`, files sorted, each listed once per tag. */
export function scanUsage(sources: Record<string, string>): Record<string, string[]> {
  const usage: Record<string, string[]> = {}
  for (const path of Object.keys(sources).sort()) {
    const text = sources[path]!
    const tags = new Set([...text.matchAll(TAG), ...text.matchAll(COMPOSABLE)].map((m) => m[1]!))
    for (const tag of tags) (usage[tag] ??= []).push(path)
  }
  return usage
}

/** Short file names for a tooltip: `src/patterns/SearchBar.vue` → `patterns/SearchBar.vue`. */
export function shortPath(path: string): string {
  return path.replace(/^\/?src\//, '')
}
