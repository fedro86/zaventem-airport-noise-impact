/**
 * Where the dev-only board lives, for src/router.ts and the views' links to it. `undefined` in
 * production builds: Vite folds the condition, so not even the path reaches the bundle (CI greps
 * dist/ for it). In a view: `v-if="BOARD_PATH"`, then `router.push(BOARD_PATH)` or
 * `router.resolve(BOARD_PATH).href`, which follows the history mode.
 */
export const BOARD_PATH: string | undefined = import.meta.env.DEV ? '/design-system' : undefined
