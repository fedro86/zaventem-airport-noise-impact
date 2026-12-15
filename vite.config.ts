import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import { designTokensPlugin } from './tooling/design-tokens-plugin.ts'
import { COLOR_TEXT } from './tooling/nuxt-ui-theme.ts'

export default defineConfig({
  // designTokensPlugin is dev-server only: it lets the board's Setup tab save tokens.
  plugins: [
    vue(),
    // Nuxt UI (AGENTS.md > Nuxt UI): write <UButton>, <UInput>... as in its docs, no import needed.
    // Only U* components and Nuxt UI composables (useToast, ...) are auto-imported: our own
    // components keep explicit imports (`dirs: []`), so dependency-cruiser still sees every edge.
    // No router or color mode inside Nuxt UI (pure layers; the theme is useTheme()).
    ui({
      components: {
        dirs: [],
        // The build sees no board (dev-only route) and would drop its components from
        // components.d.ts, which the dev server then adds back: append keeps one stable file.
        syncMode: 'append',
      },
      router: false,
      colorMode: false,
      // Icons (i-lucide-*) are bundled at build time from @iconify-json/lucide: no runtime fetch.
      icon: { clientBundle: { scan: true } },
      // Our three brand colors; the values come from our tokens (src/foundations/nuxt-ui.css).
      theme: { colors: ['primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error'] },
      ui: {
        colors: { accent: 'amber' },
        button: { compoundVariants: COLOR_TEXT },
        badge: { compoundVariants: COLOR_TEXT },
      },
    }),
    designTokensPlugin(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
