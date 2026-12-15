import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { Aircraft, TrackPoint } from '../lib/aircraft'
import { STUDY_BBOX } from '../lib/geo'
import { FetchError, describeError } from '../lib/http'
import { fetchStates } from '../lib/opensky'
import { SAMPLE_AIRCRAFT, SAMPLE_TIME } from '../data/sampleAircraft'

export const POLL_INTERVAL_MS = 30_000
/** Positions older than this are dropped from accumulated live tracks. */
const TRACK_MAX_AGE_S = 180
const TRACK_MAX_POINTS = 6

export type AircraftStatus = 'loading' | 'ready' | 'empty' | 'fallback'
export type AircraftSource = 'live' | 'sample'

interface HistoryPoint extends TrackPoint {
  t: number
}

/** True when the page URL asks for the bundled sample (`?sample=1`, also inside a hash route). */
export function sampleForced(location: Pick<Location, 'search' | 'hash'> = window.location): boolean {
  const fromSearch = new URLSearchParams(location.search).get('sample')
  const hashQuery = location.hash.includes('?') ? location.hash.slice(location.hash.indexOf('?')) : ''
  const fromHash = new URLSearchParams(hashQuery).get('sample')
  return [fromSearch, fromHash].some(v => v !== null && v !== '0' && v !== 'false')
}

export function useAircraft(options: { forceSample?: boolean } = {}) {
  const forceSample = options.forceSample ?? sampleForced()
  const status = ref<AircraftStatus>('loading')
  const source = ref<AircraftSource>(forceSample ? 'sample' : 'live')
  const aircraft = shallowRef<readonly Aircraft[]>([])
  const error = ref<string | null>(null)
  const updatedAt = ref<number | null>(null)
  const skipped = ref(0)
  const polling = ref(false)
  const busy = ref(false)
  const history = new Map<string, HistoryPoint[]>()
  let controller: AbortController | null = null
  let timer: ReturnType<typeof setInterval> | null = null
  let disposed = false

  function showSample(reason: string | null) {
    source.value = 'sample'
    aircraft.value = SAMPLE_AIRCRAFT
    updatedAt.value = SAMPLE_TIME
    error.value = reason
    status.value = forceSample ? 'ready' : 'fallback'
  }

  /** Merge a new snapshot into the per-aircraft position history to give live tracks. */
  function withHistory(list: Aircraft[], time: number): Aircraft[] {
    const seen = new Set<string>()
    const result = list.map((a) => {
      seen.add(a.icao24)
      const past = (history.get(a.icao24) ?? []).filter(p => time - p.t <= TRACK_MAX_AGE_S && p.t < time)
      const next = [...past, { lat: a.lat, lon: a.lon, altitudeM: a.altitudeM, t: time }].slice(-TRACK_MAX_POINTS)
      history.set(a.icao24, next)
      // With a single position the noise path dead-reckons a short trail instead.
      return next.length > 1 ? { ...a, track: next.map(({ lat, lon, altitudeM }) => ({ lat, lon, altitudeM })) } : a
    })
    for (const key of history.keys()) if (!seen.has(key)) history.delete(key)
    return result
  }

  async function load() {
    if (forceSample) {
      showSample(null)
      return
    }
    controller?.abort()
    const ctrl = new AbortController()
    controller = ctrl
    busy.value = true
    if (aircraft.value.length === 0 && status.value !== 'fallback') status.value = 'loading'
    try {
      const result = await fetchStates(STUDY_BBOX, { signal: ctrl.signal })
      if (ctrl !== controller) return
      const time = result.time ?? Math.floor(Date.now() / 1000)
      source.value = 'live'
      aircraft.value = withHistory(result.aircraft, time)
      updatedAt.value = time
      skipped.value = result.skipped
      error.value = null
      status.value = result.aircraft.length === 0 ? 'empty' : 'ready'
    } catch (e) {
      // Superseded by a newer request or disposed: ignore.
      if (ctrl !== controller || disposed) return
      const message = describeError(e)
      if (source.value === 'live' && status.value === 'ready' && aircraft.value.length > 0) {
        // A failed poll keeps the last live snapshot rather than flipping to the sample.
        error.value = `Last update failed: ${message}. Showing the previous live snapshot.`
      } else {
        const hint = e instanceof FetchError && e.kind === 'network'
          ? ' Browsers often block OpenSky for other sites (CORS), not only when it is down.'
          : ''
        showSample(`OpenSky could not be reached (${message}).${hint} Showing the bundled sample instead.`)
      }
    } finally {
      if (ctrl === controller) busy.value = false
    }
  }

  function stopTimer() {
    if (timer) clearInterval(timer)
    timer = null
  }

  watch(polling, (on) => {
    stopTimer()
    if (on && !forceSample) {
      void load()
      timer = setInterval(() => void load(), POLL_INTERVAL_MS)
    }
  })

  onScopeDispose(() => {
    disposed = true
    stopTimer()
    controller?.abort()
  })

  const canPoll = computed(() => !forceSample)

  return { status, source, aircraft, error, updatedAt, skipped, polling, busy, canPoll, forceSample, load }
}
