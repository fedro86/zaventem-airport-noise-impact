import { globalIgnores } from 'eslint/config'
import pluginVue from 'eslint-plugin-vue'
import { withVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'

// ESLint is for code quality. Formatting belongs to Prettier (`npm run format`).
// Import boundaries between layers are enforced by dependency-cruiser:
// see .dependency-cruiser.cjs and `npm run lint:boundaries`.

/** Files of the pure UI layers: data in via props, events out via emit. */
const PURE_LAYERS = [
  'src/components/**/*.{ts,vue}',
  'src/patterns/**/*.{ts,vue}',
  'src/layouts/**/*.{ts,vue}',
]

const PURITY_HINT =
  'components/, patterns/ and layouts/ are pure (AGENTS.md > Purity rules): take the value as a ' +
  'prop or emit an event, and let a view do the side effect.'

const restrictedGlobals = [
  'window',
  'document',
  'location',
  'history',
  'navigator',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'localStorage',
  'sessionStorage',
  'indexedDB',
].map((name) => ({ name, message: `\`${name}\` is a global side effect. ${PURITY_HINT}` }))

const routerAccess = [
  {
    selector: 'MemberExpression[property.name=/^\\$(router|route)$/]',
    message: `Do not read the router in a pure layer. ${PURITY_HINT}`,
  },
  {
    selector: 'Identifier[name=/^\\$(router|route)$/]',
    message: `Do not read the router in a pure layer. ${PURITY_HINT}`,
  },
]

/**
 * Utility classes (Tailwind, e.g. with Nuxt UI) must not bypass the tokens: no raw palette colors
 * (`bg-red-500`, `text-white/80`) and no arbitrary values (`p-[13px]`, `bg-[#fff]`). Semantic
 * utilities (`text-muted`, `bg-elevated`, `text-primary`) and layout ones (`flex`, `gap-2`) are fine.
 */
const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|' +
  'indigo|violet|purple|fuchsia|pink|rose|black|white'
const COLOR_UTILITIES =
  'bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|from|via|to|divide|' +
  'placeholder|decoration|shadow|accent|caret|inset-shadow|inset-ring'
const restrictedClasses = [
  `/^(?:[\\w-]+:)*(?:${COLOR_UTILITIES})-(?:${PALETTE})(?:-\\d{2,3})?(?:\\/\\d+)?$/`,
  '/\\[.+\\]/',
]

export default withVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,mts,tsx,vue}'],
  },
  globalIgnores([
    '**/dist/**',
    '**/coverage/**',
    '**/node_modules/**',
    'auto-imports.d.ts',
    'components.d.ts',
  ]),
  pluginVue.configs['flat/recommended'],
  vueTsConfigs.recommended,
  {
    name: 'app/pure-layers',
    files: PURE_LAYERS,
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-globals': ['error', ...restrictedGlobals],
      'no-restricted-syntax': ['error', ...routerAccess],
      'vue/no-restricted-syntax': ['error', ...routerAccess],
      'vue/no-restricted-html-elements': [
        'error',
        ...['RouterLink', 'RouterView', 'router-link', 'router-view'].map((element) => ({
          element,
          message: `<${element}> couples a pure layer to the router. Render an <a>/<slot> and emit instead. ${PURITY_HINT}`,
        })),
      ],
    },
  },
  {
    name: 'app/token-classes',
    files: ['src/**/*.vue'],
    rules: { 'vue/no-restricted-class': ['error', ...restrictedClasses] },
  },
  skipFormatting,
)
