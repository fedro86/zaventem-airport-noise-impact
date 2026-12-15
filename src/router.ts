import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'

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
        { path: '', name: 'home', component: () => import('@/views/NoiseMapView.vue') },
        { path: 'method', name: 'method', component: () => import('@/views/MethodView.vue') },
        // @scaffold:routes (keep this marker: `npm run new -- view` adds child routes above it)
      ],
    },
  ]

  if (import.meta.env.DEV && isDev) {
    routes.push({
      path: '/design-system',
      component: () => import('@/design-system/DesignSystemView.vue'),
    })
  }

  return routes
}

/**
 * Hash history (`/#/method`): the preview host serves `dist/` as static files with no rewrite
 * rules, so a deep link to a path route would 404. Every URL loads index.html.
 */
export function createAppRouter() {
  return createRouter({
    history: createWebHashHistory(import.meta.env.BASE_URL),
    routes: buildRoutes(import.meta.env.DEV),
  })
}
