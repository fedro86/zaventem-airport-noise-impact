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
      // .claude/worktrees: agents' checkouts of this repository, with their own tests.
      exclude: [...configDefaults.exclude, '.claude/worktrees/**'],
      setupFiles: ['src/__tests__/setup.ts'],
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }),
)
