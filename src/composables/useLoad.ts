/**
 * COMPOSABLE — runs a loader (usually a service call) and exposes the state a panel shows:
 * 'loading' | 'error' | 'empty' | 'ready', the same union as PanelState's `state` prop.
 *
 *   const flights = useLoad((signal) => fetchFlights({ signal }))
 *   <PanelState :state="flights.state.value" @retry="flights.reload"> ... </PanelState>
 *
 * The loader gets an AbortSignal: pass it to the service. A newer `reload()` cancels the
 * previous request and wins even if the old one answers last; leaving the component cancels
 * the pending one. Composables must not import UI layers, stores or services: the loader comes
 * in as an argument.
 */
import { getCurrentScope, onScopeDispose, readonly, ref, shallowRef } from 'vue'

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
  /** The last successful result; kept while a reload runs. */
  const data = shallowRef<T>()
  /** Why the last load failed (an HttpError from a service: see describeHttpError). */
  const error = shallowRef<unknown>()
  let current: AbortController | undefined

  async function reload(): Promise<void> {
    current?.abort()
    const controller = new AbortController()
    current = controller
    state.value = 'loading'
    error.value = undefined
    try {
      const result = await load(controller.signal)
      if (controller !== current) return
      data.value = result
      state.value = isEmpty(result) ? 'empty' : 'ready'
    } catch (cause) {
      if (controller !== current || controller.signal.aborted) return
      error.value = cause
      state.value = 'error'
    }
  }

  if (getCurrentScope()) onScopeDispose(() => current?.abort())
  if (immediate) void reload()

  return { state: readonly(state), data, error, reload }
}
