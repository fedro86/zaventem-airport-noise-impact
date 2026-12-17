import {
  createRouter,
  createWebHashHistory,
  createWebHistory,
  type RouteRecordRaw,
} from 'vue-router'
import { BOARD_PATH } from '@/boardPath'

/**
 * Builds the route table.
 * The `/design-system` board is registered only when `isDev` is true.
 * The app router calls `buildRoutes(import.meta.env.DEV)`.
 *
 * Why the extra `import.meta.env.DEV` check: `isDev` is a runtime parameter, so the bundler
 * cannot prove the branch is dead and would still emit a lazy chunk for the board.
 * Vite replaces `import.meta.env.DEV` with the literal `false` in production builds, which
 * makes the whole branch (including the dynamic import) dead code that is stripped.
 * In dev and in tests (Vitest) it is `true`, so `isDev` alone decides.
 *
 * This is the ONLY production file allowed to reference `src/design-system/`.
 */
export function buildRoutes(isDev: boolean): RouteRecordRaw[] {
  const routes: RouteRecordRaw[] = [
    {
      // ShellView renders the app chrome (header, nav, theme) once; children fill <RouterView />.
      path: '/',
      component: () => import('@/views/ShellView.vue'),
      children: [
        { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
        // @scaffold:routes (keep this marker: `npm run new -- view` adds child routes above it)
      ],
    },
  ]

  if (import.meta.env.DEV && isDev && BOARD_PATH) {
    routes.push({
      path: BOARD_PATH,
      component: () => import('@/design-system/DesignSystemView.vue'),
    })
  }

  return routes
}

/**
 * In hash mode the router reads only what follows `#`, so a query written before it
 * (`/?sample=1#/`, or `/?sample=1`, which the router turns into that) never reaches `route.query`.
 * This moves it into the route: `/app/?sample=1#/map?zoom=2` -> `/app/#/map?zoom=2&sample=1`
 * (the route's own value wins). Null when there is nothing to move.
 */
export function searchIntoHash(href: string): string | null {
  const url = new URL(href)
  if (!url.search) return null
  const route = url.hash.slice(1) || '/'
  const at = route.indexOf('?')
  const query = new URLSearchParams(at < 0 ? '' : route.slice(at + 1))
  new URLSearchParams(url.search).forEach((value, key) => {
    if (!query.has(key)) query.append(key, value)
  })
  return `${url.pathname}#${at < 0 ? route : route.slice(0, at)}?${query}`
}

/**
 * URLs are paths (`/settings`) unless the build sets VITE_ROUTER_HISTORY=hash (`/#/settings`):
 * for a static host that answers 404 to a deep link instead of serving index.html (GitHub Pages,
 * a bucket, a PR preview). Links built with `router.resolve(...).href` follow either mode, and
 * `route.query` holds `?flag=1` in both (searchIntoHash): read flags there, not from `location`.
 */
export function createAppRouter() {
  const base = import.meta.env.BASE_URL
  const hash = import.meta.env.VITE_ROUTER_HISTORY === 'hash'
  if (hash) {
    const moved = searchIntoHash(window.location.href)
    if (moved) window.history.replaceState(window.history.state, '', moved)
  }
  return createRouter({
    history: hash ? createWebHashHistory(base) : createWebHistory(base),
    routes: buildRoutes(import.meta.env.DEV),
  })
}
