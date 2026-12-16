/**
 * COMPOSABLE — reusable reactive logic. Applies the theme via `data-theme` on <html>.
 * Composables must not import UI layers, stores, or services.
 */
import { effectScope, ref, watchEffect } from 'vue'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'almost-a-cms:theme'

function initialTheme(): Theme {
  // The product is a dark, map-first dashboard: dark unless the user chose light.
  if (typeof window === 'undefined') return 'dark'
  const saved = window.localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return 'dark'
}

// Module-level state: one theme shared by the whole app.
const theme = ref<Theme>(initialTheme())
let applied = false

export function useTheme() {
  if (!applied && typeof document !== 'undefined') {
    applied = true
    // Detached scope: the effect must outlive whichever component called useTheme() first.
    effectScope(true).run(() => {
      watchEffect(() => {
        document.documentElement.dataset.theme = theme.value
        // Libraries such as Tailwind/Nuxt UI key their dark styles on a `.dark` class.
        document.documentElement.classList.toggle('dark', theme.value === 'dark')
        window.localStorage.setItem(STORAGE_KEY, theme.value)
      })
    })
  }

  function setTheme(next: Theme) {
    theme.value = next
  }

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }

  return { theme, setTheme, toggleTheme }
}
