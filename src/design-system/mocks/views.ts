/**
 * Registry of views previewed in the Views tab.
 * Add an entry whenever a new view/route is added
 * (src/__tests__/board-sync.test.ts fails if a routed screen is missing here).
 */

/** Parent views: render the app chrome around child routes (no preview of their own). */
export const shellViews = [
  {
    name: 'ShellView',
    description:
      'Parent route of every screen: CanvasLayout header (brand, AppNav from two screens up, theme toggle); each screen renders its own CanvasLayout.',
  },
]

/** Routed screens, previewed in an iframe. */
export const viewPreviews = [
  {
    name: 'HomeView',
    path: '/',
    description:
      'The noise dashboard: map with the relative noise field and aircraft, wind now with the runway hint, the next days as strips, the aircraft source and the placeholder levels.',
  },
  // @scaffold:views (keep this marker: `npm run new -- view` adds entries above it)
]
