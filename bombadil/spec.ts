/**
 * Bombadil specification for the production build (`npm run test:ui`).
 *
 * Bombadil explores the app in a real Chrome (clicks, typing, scrolling, back/forward) and checks
 * every property below in every state it reaches; a violation comes with the trace that led to it.
 * Docs: https://antithesishq.github.io/bombadil/
 *
 * Everything this module exports must be a property (a Formula) or an action generator.
 * With a custom spec the defaults are not applied on their own: they are re-exported here.
 */
// Temporal operators come from the package root; state, actions and defaults from the driver.
import { always, eventually } from '@antithesishq/bombadil'
import { actions, extract, registerCustomAction, weighted } from '@antithesishq/bombadil/browser'
import { defaultActions } from '@antithesishq/bombadil/browser/defaults'

// Default properties: no uncaught exceptions, unhandled rejections, console errors or HTTP
// error codes. The default actions are mixed with ours at the end of the file.
export * from '@antithesishq/bombadil/browser/defaults/properties'

// ---------------------------------------------------------------------------------------------
// State

/** The theme on <html>, as useTheme() applies it: `data-theme` plus Tailwind's `.dark` class. */
const theme = extract((state) => ({
  data: state.document.documentElement.dataset.theme ?? null,
  dark: state.document.documentElement.classList.contains('dark'),
}))

/** The app's main navigation (AppNav), if the shell is on screen. */
const nav = extract((state) => {
  const menu = state.document.querySelector('nav[aria-label="Main"]')
  if (!menu) return null
  return {
    path: state.window.location.pathname,
    current: [...menu.querySelectorAll('a[aria-current="page"]')].map(
      (a) => a.getAttribute('href') ?? '',
    ),
  }
})

const boardOnScreen = extract(
  (state) => state.document.body?.textContent?.includes('Design System Board') ?? false,
)

/** Something to interact with is on screen: the app has mounted and rendered a route. */
const interactive = extract(
  (state) => state.document.querySelector('a[href], button, input, select, textarea') !== null,
)

const onDashboard = extract((state) => state.window.location.pathname === '/dashboard')

/** Titles in the dashboard's page list (first column of the table). */
const listedPages = extract((state) =>
  [...state.document.querySelectorAll('section[aria-label="Pages"] tbody tr')].map(
    (row) => row.querySelector('td')?.textContent?.trim() ?? '',
  ),
)

/** The term of the search that produced this state, if the last action was `searchPages`. */
const searchedFor = extract((state) => {
  const action = state.lastAction
  if (action && typeof action === 'object' && 'Custom' in action) {
    // The types say `args`, but Bombadil 0.8.1 records the arguments as `arguments`.
    const custom = action.Custom as { name: string; args?: unknown[]; arguments?: unknown[] }
    const args = custom.arguments ?? custom.args ?? []
    if (custom.name === 'searchPages') return String(args[0] ?? '')
  }
  return null
})

// ---------------------------------------------------------------------------------------------
// Properties

/** Exactly one theme is applied, and the `.dark` class agrees with `data-theme`. */
export const themeIsConsistent = always(() => {
  const { data, dark } = theme.current
  return (data === 'light' && !dark) || (data === 'dark' && dark)
})

/**
 * Wherever the shell is shown, one nav entry is the current page, and it is the URL's.
 * "Eventually, within 2 s": right after Back/Forward the URL changes before vue-router has
 * loaded the screen's lazy chunk, so for a few milliseconds the old entry is still current.
 */
const navAgreesWithUrl = () => {
  const state = nav.current
  if (!state) return true
  return state.current.length === 1 && state.current[0] === state.path
}
export const navMatchesUrl = always(eventually(navAgreesWithUrl).within(2, 'seconds'))

/** The design board is dev-only (AGENTS.md > The board is dev-only): never in this build. */
export const boardNeverInProduction = always(() => !boardOnScreen.current)

/** After a search, the list settles on pages whose title contains the term. */
export const searchFindsMatchingPages = always(() => {
  const term = searchedFor.current
  if (term === null) return true
  const needle = term.trim().toLowerCase()
  return eventually(() =>
    listedPages.current.every((title) => title.toLowerCase().includes(needle)),
  ).within(3, 'seconds')
})

// ---------------------------------------------------------------------------------------------
// Actions

/** Types a term into the dashboard search and submits it, as a person would. */
const searchPages = registerCustomAction('searchPages', async (document, _window, term: string) => {
  const input = document.querySelector<HTMLInputElement>(
    'section[aria-label="Pages"] input[type="search"]',
  )
  const form = input?.form
  if (!input || !form) return
  input.value = term
  input.dispatchEvent(new Event('input', { bubbles: true }))
  form.requestSubmit()
})

/** Terms from the stub data (src/services/itemsApi.ts), plus ones that match nothing. */
const SEARCH_TERMS = ['blog', 'Pricing', 'page', '  contact  ', 'zzz', '']

const dashboardSearch = actions(() =>
  onDashboard.current ? SEARCH_TERMS.map((term) => searchPages(term)) : [],
)

/**
 * Opens the board's URL directly: clicks alone never reach it in production. Only from the
 * shell: on the board's (blank) URL it would be almost the only action left, and the run
 * would keep reloading it instead of exploring; the default Back action brings it home.
 */
const openBoardUrl = registerCustomAction('openBoardUrl', async (_document, window) => {
  window.location.assign('/design-system')
})

const tryTheBoard = actions(() => (nav.current ? [openBoardUrl()] : []))

/**
 * The one exported generator: mostly the default actions (clicks, inputs, scroll,
 * back/forward/reload), now and then a dashboard search, rarely the board's URL, and waiting
 * while the page is still blank.
 */
/**
 * Waits while nothing is interactive. The first state can be the blank page before Vue mounts
 * (slow CI runners): the default actions then offer one Reload and one Wait and nothing else,
 * and Bombadil stops with "no actions available" instead of exploring.
 */
const waitForApp = actions(() => (interactive.current ? [] : ['Wait']))

export const explore = weighted([
  [20, defaultActions],
  [3, dashboardSearch],
  [1, tryTheBoard],
  [5, waitForApp],
])
