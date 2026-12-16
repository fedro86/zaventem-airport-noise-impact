/**
 * Stylelint enforces the token rule from AGENTS.md:
 * "Style with semantic tokens from src/foundations/; never hard-code colors or spacing."
 *
 * Outside src/foundations/, the properties below must use `var(--token)` (or a keyword such as
 * `transparent`, `inherit`, `0`, `auto`). Layout sizes (width, height, grid tracks) and borders
 * are not checked: only design decisions that have a token.
 */
const TOKEN_PROPERTIES = [
  // Colors
  'color',
  'background',
  'background-color',
  '/^border(-(top|right|bottom|left|block|inline))?-color$/',
  'outline-color',
  'fill',
  'stroke',
  'caret-color',
  'accent-color',
  // Spacing
  '/^(margin|padding)(-(top|right|bottom|left|block|inline)(-(start|end))?)?$/',
  '/^(row-|column-)?gap$/',
  // Shape, depth, type
  'border-radius',
  'box-shadow',
  'z-index',
  'font-family',
  'font-size',
  'font-weight',
]

export default {
  extends: ['stylelint-config-recommended-vue'],
  plugins: ['stylelint-declaration-strict-value'],
  rules: {
    'scale-unlimited/declaration-strict-value': [
      TOKEN_PROPERTIES,
      {
        ignoreValues: [
          'transparent',
          'currentColor',
          'currentcolor',
          'inherit',
          'initial',
          'unset',
          'none',
          '0',
          'auto',
        ],
        disableFix: true,
        message:
          'Hard-coded value for "${property}". Use a token from src/foundations/ ' +
          '(var(--color-*), var(--space-*), var(--radius-*), ...). If no token fits, add one in ' +
          'src/foundations/ and show it in the Foundations tab (AGENTS.md > Keep the board in sync).',
      },
    ],
    // Raw palette tokens are for themes.css only; components consume semantic tokens.
    'declaration-property-value-disallowed-list': [
      { '/.*/': ['/var\\(\\s*--color-[a-z]+-\\d+/'] },
      {
        message:
          'Raw palette token used outside src/foundations/. Use a semantic token ' +
          '(--color-text, --color-on-danger, ...) defined in src/foundations/themes.css.',
      },
    ],
  },
  overrides: [
    {
      // Foundations define the tokens, so they are the one place raw values belong.
      files: ['src/foundations/**/*.css'],
      rules: {
        'scale-unlimited/declaration-strict-value': null,
        'declaration-property-value-disallowed-list': null,
      },
    },
  ],
}
