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
      'Parent route of every screen: AppShellLayout + brand + AppNav (Noise map, Method), wired to the router; forces the dark theme.',
  },
]

export interface ViewPreview {
  name: string
  path: string
  description: string
  /** Page query string for the preview iframe (e.g. `?sample=1`). */
  query?: string
}

/** Routed screens, previewed in an iframe (hash routes: the src is the query, `#`, the path). */
export const viewPreviews: ViewPreview[] = [
  {
    name: 'NoiseMapView',
    path: '/',
    description:
      'The dashboard: MapDashboardLayout with NoiseMap (kernel field, aircraft, reference edges), WindNowPanel, ForecastPanel, TrafficPanel, NoiseLegend and NoiseLevelTable, fed by Open-Meteo and OpenSky (or the sample). The preview forces the sample (?sample=1) but still calls Open-Meteo.',
    query: '?sample=1',
  },
  {
    name: 'MethodView',
    path: '/method',
    description:
      'How the field is built and what it is not: kernel, placeholder levels (NoiseLevelTable), data sources and the runway rule.',
  },
  // @scaffold:views (keep this marker: `npm run new -- view` adds entries above it)
]
