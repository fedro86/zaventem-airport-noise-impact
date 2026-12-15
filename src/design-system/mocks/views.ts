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
      'Parent route of every screen: AppShellLayout + AppLogo + AppNav + theme toggle + UserMenu, wired to the router and the settings store.',
  },
]

/** Routed screens, previewed in an iframe. */
export const viewPreviews = [
  {
    name: 'HomeView',
    path: '/',
    description:
      'Start page: LayerStack, UButton links to the board (dev only) and the next steps, inside ShellView.',
  },
  {
    name: 'DashboardView',
    path: '/dashboard',
    description:
      'Content overview: ContentMosaic filtering a UTable of pages (ContentTile status, last edit), SearchBar and EmptyState, fed by the stub items API.',
  },
  {
    name: 'SettingsView',
    path: '/settings',
    description:
      'Profile (live UAvatar, UFormField + UInput, save or discard), Appearance (ThemePicker on useTheme) and Notifications (USwitch with descriptions), fed by the settings store.',
  },
  // @scaffold:views (keep this marker: `npm run new -- view` adds entries above it)
]
