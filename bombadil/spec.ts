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

/** The route in the hash (`#/method?x=1` → `/method`): the app uses hash history. */
const hashPath = (hash: string) => hash.replace(/^#/, '').split('?')[0] || '/'

/** The app's main navigation (AppNav), if the shell is on screen. */
const nav = extract((state) => {
  const menu = state.document.querySelector('nav[aria-label="Main"]')
  if (!menu) return null
  return {
    path: hashPath(state.window.location.hash),
    current: [...menu.querySelectorAll('a[aria-current="page"]')].map((a) =>
      hashPath(a.getAttribute('href') ?? ''),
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

const onNoiseMap = extract(
  (state) =>
    state.document.querySelector('nav[aria-label="Main"]') !== null &&
    hashPath(state.window.location.hash) === '/',
)

/** The dashboard's map and panels, when the noise map screen is shown. */
const dashboard = extract((state) => ({
  map: state.document.querySelector('.noise-map .leaflet-container') !== null,
  statuses: [...state.document.querySelectorAll('section[data-status]')].map(
    (section) => section.getAttribute('data-status') ?? '',
  ),
  sample: state.document.body?.textContent?.includes('Sample data') ?? false,
  sampleSaid:
    (state.document.body?.textContent?.includes('Sample aircraft, not live') ?? false) ||
    (state.document.body?.textContent?.includes('bundled sample') ?? false) ||
    (state.document.body?.textContent?.includes('Sample forced') ?? false),
}))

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

/** On the noise map screen, the Leaflet map is on screen (failures stay inside panels). */
export const mapAlwaysShown = always(() => {
  if (!onNoiseMap.current) return true
  return eventually(() => !onNoiseMap.current || dashboard.current.map).within(3, 'seconds')
})

/** Every panel is in exactly one known state. */
export const panelsHaveAKnownState = always(() =>
  dashboard.current.statuses.every((status) =>
    ['loading', 'error', 'empty', 'ready'].includes(status),
  ),
)

/** Whenever sample aircraft are shown, the page says they are not live. */
export const sampleIsDisclosed = always(
  () => !dashboard.current.sample || dashboard.current.sampleSaid,
)

// ---------------------------------------------------------------------------------------------
// Actions

/** Turns the opt-in OpenSky polling on or off, as a person would. */
const togglePolling = registerCustomAction('togglePolling', async (document) => {
  document
    .querySelector<HTMLButtonElement>('section[aria-label="Aircraft"] button[role="switch"]')
    ?.click()
})

/** Refreshes the weather from the wind panel. */
const refreshWeather = registerCustomAction('refreshWeather', async (document) => {
  document.querySelector<HTMLButtonElement>('button[aria-label="Refresh weather"]')?.click()
})

const dashboardActions = actions(() =>
  onNoiseMap.current ? [togglePolling(), refreshWeather()] : [],
)

/**
 * Opens the board's URL directly: clicks alone never reach it in production. Only from the
 * shell: on the board's (blank) URL it would be almost the only action left, and the run
 * would keep reloading it instead of exploring; the default Back action brings it home.
 */
const openBoardUrl = registerCustomAction('openBoardUrl', async (_document, window) => {
  window.location.assign('/#/design-system')
})

const tryTheBoard = actions(() => (nav.current ? [openBoardUrl()] : []))

/**
 * Waits while nothing is interactive. The first state can be the blank page before Vue mounts
 * (slow CI runners): the default actions then offer one Reload and one Wait and nothing else,
 * and Bombadil stops with "no actions available" instead of exploring.
 */
const waitForApp = actions(() => (interactive.current ? [] : ['Wait']))

/**
 * The one exported generator: mostly the default actions (clicks, inputs, scroll,
 * back/forward/reload), now and then polling or a weather refresh, rarely the board's URL, and
 * waiting while the page is still blank.
 */
export const explore = weighted([
  [20, defaultActions],
  [3, dashboardActions],
  [1, tryTheBoard],
  [5, waitForApp],
])
