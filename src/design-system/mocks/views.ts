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
      'Full-height router outlet for the single-surface dashboard (HomeView owns CanvasLayout).',
  },
]

/** Routed screens, previewed in an iframe. */
export const viewPreviews = [
  {
    name: 'HomeView',
    path: '/',
    description:
      'Zaventem (EBBR) aircraft noise dashboard: CanvasLayout with Leaflet dark map, Gaussian kernel noise field, wind/runway panel and OpenSky/sample traffic panel.',
  },
  // @scaffold:views (keep this marker: `npm run new -- view` adds entries above it)
]
