/**
 * Helpers for the repository guard tests (src/__tests__/*.test.ts).
 * Test-only: excluded from the app build by tsconfig.app.json.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { RouteRecordRaw } from 'vue-router'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

export const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')

/** Component names (file name without `.vue`) of the SFCs directly inside `dir`. */
export const sfcNames = (dir: string) =>
  readdirSync(join(ROOT, dir))
    .filter((file) => file.endsWith('.vue'))
    .map((file) => basename(file, '.vue'))

/** Full paths of every route record, children included (`/` + `settings` => `/settings`). */
export function flattenPaths(routes: RouteRecordRaw[], parent = ''): string[] {
  return routes.flatMap((route) => {
    const path = route.path.startsWith('/')
      ? route.path
      : `${parent.replace(/\/$/, '')}/${route.path}`.replace(/\/$/, '') || '/'
    return [path, ...flattenPaths(route.children ?? [], path)]
  })
}

/** Paths of routes that render a screen of their own (leaves of the route tree). */
export function leafPaths(routes: RouteRecordRaw[], parent = ''): string[] {
  return routes.flatMap((route) => {
    const [path = '/'] = flattenPaths([route], parent)
    return route.children?.length ? leafPaths(route.children, path) : [path]
  })
}
