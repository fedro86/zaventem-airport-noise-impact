/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueRouter from 'vue-router/vite'
import ui from '@nuxt/ui/vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vueRouter({
      dts: 'src/route-map.d.ts'
    }),
    vue(),
    ui({
      // The dashboard is dark-only.
      colorMode: false,
      // Bundle every Lucide icon the app uses so nothing is fetched from the Iconify API at runtime.
      // Weather icons are picked at runtime (skyIcon), so the scanner cannot see them: list them.
      icon: {
        clientBundle: {
          scan: true,
          icons: [
            'lucide:sun', 'lucide:moon', 'lucide:cloud-sun', 'lucide:cloud-moon', 'lucide:cloud',
            'lucide:cloud-fog', 'lucide:cloud-drizzle', 'lucide:cloud-rain', 'lucide:cloud-snow',
            'lucide:cloud-lightning', 'lucide:circle-help', 'lucide:inbox', 'lucide:triangle-alert', 'lucide:circle-x'
          ]
        }
      },
      ui: {
        colors: {
          primary: 'amber',
          neutral: 'zinc'
        }
      }
    })
  ],
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
    unstubGlobals: true
  }
})
