import { onBeforeUnmount, ref, shallowRef } from 'vue'
import { describeError } from '../lib/http'
import { fetchStates, mergeHistory, type Aircraft } from '../lib/opensky'
import { loadSample } from '../lib/sample'

export type AircraftStatus = 'loading' | 'ready' | 'empty' | 'error'
export type AircraftSource = 'live' | 'sample'

export const POLL_INTERVAL_MS = 30_000

/** True when the page URL asks for the bundled sample (`?sample=1`, also inside the hash). */
export function wantsSample(location: Pick<Location, 'search' | 'hash'> = window.location): boolean {
  const fromSearch = new URLSearchParams(location.search).get('sample')
  const hashQuery = location.hash.includes('?') ? location.hash.slice(location.hash.indexOf('?')) : ''
  const fromHash = new URLSearchParams(hashQuery).get('sample')
  return [fromSearch, fromHash].some(v => v === '1' || v === 'true')
}

export function useAircraft(options: { forceSample?: boolean } = {}) {
  const status = ref<AircraftStatus>('loading')
  const source = ref<AircraftSource | null>(null)
  const aircraft = shallowRef<Aircraft[]>([])
  /** Why we are not showing live data, or why the last poll failed. */
  const notice = ref<string | null>(null)
  const updatedAt = ref<Date | null>(null)
  const skipped = ref(0)
  const polling = ref(false)
  const busy = ref(false)
  const forced = options.forceSample ?? false
  let timer: ReturnType<typeof setInterval> | null = null
  let request = 0

  function showSample(reason: string | null) {
    try {
      const result = loadSample()
      aircraft.value = result.aircraft
      skipped.value = result.skipped
      source.value = 'sample'
      updatedAt.value = result.time ? new Date(result.time * 1000) : null
      notice.value = reason
      status.value = result.aircraft.length ? 'ready' : 'empty'
    } catch (e) {
      aircraft.value = []
      notice.value = `Sample could not be loaded: ${describeError(e)}`
      status.value = 'error'
    }
  }

  /** Fetch live states. On failure keep what we have, or fall back to the sample. */
  async function loadLive() {
    const id = ++request
    busy.value = true
    if (!aircraft.value.length) status.value = 'loading'
    try {
      const result = await fetchStates()
      if (id !== request) return
      aircraft.value = source.value === 'live' ? mergeHistory(aircraft.value, result.aircraft) : result.aircraft
      skipped.value = result.skipped
      source.value = 'live'
      updatedAt.value = result.time ? new Date(result.time * 1000) : new Date()
      notice.value = null
      status.value = result.aircraft.length ? 'ready' : 'empty'
    } catch (e) {
      if (id !== request) return
      const reason = `OpenSky could not be reached (${describeError(e)}).`
      if (source.value === 'live' && aircraft.value.length) {
        notice.value = `${reason} Showing the last live positions.`
      } else {
        showSample(`${reason} Showing the bundled sample instead.`)
      }
    } finally {
      if (id === request) busy.value = false
    }
  }

  function stopPolling() {
    if (timer) clearInterval(timer)
    timer = null
    polling.value = false
  }

  function setPolling(on: boolean) {
    stopPolling()
    if (!on || forced) return
    polling.value = true
    void loadLive()
    timer = setInterval(() => void loadLive(), POLL_INTERVAL_MS)
  }

  function switchToSample() {
    stopPolling()
    request++
    busy.value = false
    showSample(null)
  }

  function start() {
    if (forced) showSample(null)
    else void loadLive()
  }

  onBeforeUnmount(stopPolling)

  return { status, source, aircraft, notice, updatedAt, skipped, polling, busy, forced, start, loadLive, setPolling, switchToSample }
}
