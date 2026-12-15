import { onScopeDispose, ref, shallowRef } from 'vue'
import { FetchError, describeError } from '../lib/http'
import { fetchForecast, type WeatherReport } from '../lib/weather'

export type WeatherStatus = 'loading' | 'ready' | 'empty' | 'error'

export function useWeather() {
  const status = ref<WeatherStatus>('loading')
  const report = shallowRef<WeatherReport | null>(null)
  const error = ref<string | null>(null)
  const loadedAt = ref<Date | null>(null)
  const busy = ref(false)
  let controller: AbortController | null = null

  async function refresh() {
    controller?.abort()
    const ctrl = new AbortController()
    controller = ctrl
    busy.value = true
    // Keep showing the previous report while refreshing; only a first load shows the skeleton.
    if (!report.value) status.value = 'loading'
    try {
      const result = await fetchForecast({ signal: ctrl.signal })
      if (ctrl !== controller) return
      report.value = result
      error.value = null
      loadedAt.value = new Date()
      status.value = 'ready'
    } catch (e) {
      if (ctrl !== controller) return
      report.value = null
      error.value = describeError(e)
      status.value = e instanceof FetchError && e.kind === 'empty' ? 'empty' : 'error'
    } finally {
      if (ctrl === controller) busy.value = false
    }
  }

  onScopeDispose(() => {
    controller?.abort()
    controller = null
  })

  return { status, report, error, loadedAt, busy, refresh }
}
