import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'node',
      // Tests never fetch stylesheets (the Setup tab links web fonts for its preview).
      environmentOptions: {
        happyDOM: {
          settings: { disableCSSFileLoading: true, handleDisabledFileLoadingAsSuccess: true },
        },
      },
      exclude: [...configDefaults.exclude],
      // Tests never reach the network: fetch refuses every request unless a test mocks it.
      setupFiles: ['src/__tests__/no-network.ts'],
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }),
)
