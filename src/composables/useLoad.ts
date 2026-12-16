/**
 * COMPOSABLE — runs a loader (usually a service call) and exposes what a panel shows:
 * `state` ('loading' | 'error' | 'empty' | 'ready', the union of PanelState's `state` prop),
 * plus `refreshing` and `stale` once there is something on screen.
 *
 *   const flights = useLoad((signal) => fetchFlights({ signal }))
 *   <PanelState v-bind="flights.panel.value" @retry="flights.reload"> ... </PanelState>
 *
 * The first load shows `loading`, a failure without data shows `error`. A reload with data
 * already shown keeps it: `refreshing` is true meanwhile, and if it fails the old data stays
 * with `stale` true and the cause in `error` (PanelState then offers a retry above the content).
 * The loader gets an AbortSignal: pass it to the service. A newer `reload()` cancels the
 * previous request and wins even if the old one answers last; leaving the component cancels
 * the pending one. Composables must not import UI layers, stores or services: the loader comes
 * in as an argument.
 */
import { computed, getCurrentScope, onScopeDispose, readonly, ref, shallowRef } from 'vue'

export type LoadState = 'loading' | 'error' | 'empty' | 'ready'

export interface UseLoadOptions<T> {
  /** When the result counts as "nothing to show". Default: null, undefined or an empty array. */
  isEmpty?: (data: T) => boolean
  /** Start loading at once (default) or wait for the first `reload()`. */
  immediate?: boolean
}

const isNothing = (data: unknown) =>
  data === null || data === undefined || (Array.isArray(data) && data.length === 0)

export function useLoad<T>(
  load: (signal: AbortSignal) => Promise<T>,
  { isEmpty = isNothing, immediate = true }: UseLoadOptions<T> = {},
) {
  const state = ref<LoadState>('loading')
  /** A reload is running while the last result stays on screen. */
  const refreshing = ref(false)
  /** The last reload failed: the result on screen is the one before (the cause is in `error`). */
  const stale = ref(false)
  /** The last successful result; kept while a reload runs and when it fails. */
  const data = shallowRef<T>()
  /** Why the last load failed (an HttpError from a service: see describeHttpError). */
  const error = shallowRef<unknown>()
  let current: AbortController | undefined

  async function reload(): Promise<void> {
    current?.abort()
    const controller = new AbortController()
    current = controller
    const shown = state.value === 'ready' || state.value === 'empty'
    if (shown) refreshing.value = true
    else {
      state.value = 'loading'
      error.value = undefined
    }
    try {
      const result = await load(controller.signal)
      if (controller !== current) return
      data.value = result
      state.value = isEmpty(result) ? 'empty' : 'ready'
      error.value = undefined
      stale.value = false
    } catch (cause) {
      if (controller !== current || controller.signal.aborted) return
      error.value = cause
      if (shown) stale.value = true
      else state.value = 'error'
    } finally {
      if (controller === current) refreshing.value = false
    }
  }

  if (getCurrentScope()) onScopeDispose(() => current?.abort())
  if (immediate) void reload()

  /** PanelState's props in one object: `<PanelState v-bind="x.panel.value">`. */
  const panel = computed(() => ({
    state: state.value,
    refreshing: refreshing.value,
    stale: stale.value,
  }))

  return {
    state: readonly(state),
    refreshing: readonly(refreshing),
    stale: readonly(stale),
    panel,
    data,
    error,
    reload,
  }
}
