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

/**
 * The app's main navigation (AppNav), if the shell is on screen. Paths are the router's, in
 * either history mode: `/dashboard` and `#/dashboard` (VITE_ROUTER_HISTORY=hash) both read
 * `/dashboard`. Extractors run in the page, so each one carries its own helpers.
 */
const nav = extract((state) => {
  const menu = state.document.querySelector('nav[aria-label="Main"]')
  if (!menu) return null
  const route = (href: string) => (href.startsWith('#/') ? href.slice(1).split('?')[0]! : href)
  const { hash, pathname } = state.window.location
  return {
    path: hash.startsWith('#/') ? route(hash) : pathname,
    current: [...menu.querySelectorAll('a[aria-current="page"]')].map((a) =>
      route(a.getAttribute('href') ?? ''),
    ),
  }
})

/** The app chrome (ShellView marks it `data-shell`, in either frame) is on screen. */
const shellOnScreen = extract((state) => state.document.querySelector('[data-shell]') !== null)

const boardOnScreen = extract(
  (state) => state.document.body?.textContent?.includes('Design System Board') ?? false,
)

/** Something to interact with is on screen: the app has mounted and rendered a route. */
const interactive = extract(
  (state) => state.document.querySelector('a[href], button, input, select, textarea') !== null,
)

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

/** The design board is dev-only (AGENTS.md > Keep the board in sync): never in this build. */
export const boardNeverInProduction = always(() => !boardOnScreen.current)

// ---------------------------------------------------------------------------------------------
// The noise dashboard (HomeView)

/** The dashboard's map, legend and Aircraft panel state, when it is on screen. */
const dashboard = extract((state) => {
  const map = state.document.querySelector(
    '[aria-label="Map of aircraft noise around Brussels Airport"]',
  )
  if (!map) return null
  const legend = state.document.querySelector('[aria-label="Noise legend"]')
  const aircraft = state.document.getElementById('traffic-title')?.closest('section')
  return {
    leaflet: map.classList.contains('leaflet-container'),
    legend: legend?.textContent ?? '',
    aircraftState: aircraft?.querySelector('[data-state]')?.getAttribute('data-state') ?? null,
  }
})

/** Whatever fails (OpenSky, Open-Meteo, tiles), the map stays a working Leaflet map. */
export const mapKeepsWorking = always(() => {
  const d = dashboard.current
  return !d || d.leaflet
})

/** The colour is always explained as relative, never as a contour or a measurement. */
export const legendSaysRelative = always(() => {
  const d = dashboard.current
  return !d || d.legend.includes('Not a regulatory')
})

/**
 * The Aircraft panel never stays loading: live positions or, if OpenSky cannot be reached
 * (its timeout is 10 s), the bundled sample.
 */
export const aircraftPanelSettles = always(
  eventually(() => {
    const d = dashboard.current
    return !d || d.aircraftState !== 'loading'
  }).within(20, 'seconds'),
)

// ---------------------------------------------------------------------------------------------
// Actions

/**
 * Opens the board's URL directly: clicks alone never reach it in production. Only from the
 * shell: on the board's (blank) URL it would be almost the only action left, and the run
 * would keep reloading it instead of exploring; the default Back action brings it home.
 */
const openBoardUrl = registerCustomAction('openBoardUrl', async (_document, window) => {
  // Hash history (VITE_ROUTER_HISTORY=hash) keeps the route after the `#`.
  window.location.assign(
    window.location.hash.startsWith('#/') ? '/#/design-system' : '/design-system',
  )
})

const tryTheBoard = actions(() => (shellOnScreen.current ? [openBoardUrl()] : []))

/**
 * Waits while nothing is interactive. The first state can be the blank page before Vue mounts
 * (slow CI runners): the default actions then offer one Reload and one Wait and nothing else,
 * and Bombadil stops with "no actions available" instead of exploring.
 */
const waitForApp = actions(() => (interactive.current ? [] : ['Wait']))

/**
 * The one exported generator: mostly the default actions (clicks, inputs, scroll,
 * back/forward/reload), rarely the board's URL, and waiting while the page is still blank.
 */
export const explore = weighted([
  [20, defaultActions],
  [1, tryTheBoard],
  [5, waitForApp],
])
