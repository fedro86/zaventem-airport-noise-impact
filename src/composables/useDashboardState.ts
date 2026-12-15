import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { POLL_INTERVAL_MS } from '../domain/constants'
import type { AircraftRecord, TrackPoint } from '../domain/noiseKernel'
import type { WeatherData } from '../domain/weather'
import { SAMPLE_AIRCRAFT } from '../data/sampleAircraft'
import { fetchOpenSkyAircraft } from '../services/opensky'
import { fetchEbbrWeather } from '../services/openMeteo'
import type { PanelStatus } from '../components/WeatherPanel.vue'
import type { AircraftDataSource } from '../components/AircraftPanel.vue'

const MAX_TRACK_POINTS = 8
const TRACK_TTL_MS = 5 * 60 * 1000

export function isSampleQueryForced(search?: string, hash?: string): boolean {
  const effectiveSearch =
    search ?? (typeof window !== 'undefined' ? window.location.search : '')
  const effectiveHash =
    hash ?? (typeof window !== 'undefined' ? window.location.hash : '')

  const searchParams = new URLSearchParams(effectiveSearch)
  if (searchParams.get('sample') === '1') return true

  const hashQueryIdx = effectiveHash.indexOf('?')
  if (hashQueryIdx !== -1) {
    const hashParams = new URLSearchParams(effectiveHash.slice(hashQueryIdx + 1))
    if (hashParams.get('sample') === '1') return true
  }

  return false
}

function formatClockLabel(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(date)
  } catch {
    return date.toISOString().slice(11, 19)
  }
}

export interface DashboardStateOptions {
  fetchImpl?: typeof fetch
  autoLoad?: boolean
  search?: string
  hash?: string
}

export function useDashboardState(options: DashboardStateOptions = {}) {
  const forcedSample = ref(isSampleQueryForced(options.search, options.hash))

  // Aircraft / OpenSky state
  const aircraftStatus = ref<PanelStatus>('loading')
  const aircraftSource = ref<AircraftDataSource>(forcedSample.value ? 'sample' : 'live')
  const fallbackActive = ref(false)
  const pollingEnabled = ref(false)
  const isAircraftRefreshing = ref(false)
  const aircraftError = ref<string | null>(null)
  const aircraftLastUpdated = ref<string | null>(null)
  const aircraft = ref<AircraftRecord[]>([])
  const selectedIcao24 = ref<string | null>(null)

  // Live position track history accumulated across polls
  const liveTrackHistory = new Map<string, TrackPoint[]>()
  let pollTimerId: ReturnType<typeof setInterval> | null = null

  // Weather / Open-Meteo state
  const weatherStatus = ref<PanelStatus>('loading')
  const weatherData = ref<WeatherData | null>(null)
  const weatherError = ref<string | null>(null)
  const isWeatherRefreshing = ref(false)

  const activeRunwayGroup = computed(
    () => weatherData.value?.current?.runwayHint.group ?? null
  )

  const dataSourceLabel = computed(() => {
    if (aircraftSource.value === 'live') return 'Live OpenSky'
    if (forcedSample.value) return 'Sample (?sample=1)'
    if (fallbackActive.value) return 'Bundled Sample (fallback)'
    return 'Bundled Sample'
  })

  function loadBundledSample(reasonError: string | null = null): void {
    aircraftSource.value = 'sample'
    aircraft.value = SAMPLE_AIRCRAFT.map(ac => ({
      ...ac,
      track: ac.track ? ac.track.map(pt => ({ ...pt })) : undefined
    }))
    aircraftLastUpdated.value = 'Bundled snapshot'

    if (reasonError) {
      aircraftError.value = reasonError
      fallbackActive.value = true
      aircraftStatus.value = 'error'
    } else {
      aircraftError.value = null
      fallbackActive.value = false
      aircraftStatus.value = aircraft.value.length > 0 ? 'ready' : 'empty'
    }
  }

  function mergeLiveTracks(incoming: AircraftRecord[], nowMs: number): AircraftRecord[] {
    const activeIds = new Set<string>()
    const enriched = incoming.map((ac) => {
      activeIds.add(ac.icao24)
      const prev = (liveTrackHistory.get(ac.icao24) ?? []).filter(
        pt => !pt.timestampMs || nowMs - pt.timestampMs <= TRACK_TTL_MS
      )
      const nextPt: TrackPoint = {
        lat: ac.lat,
        lon: ac.lon,
        altitudeM: ac.onGround ? 0 : ac.altitudeM,
        timestampMs: nowMs
      }
      const last = prev[prev.length - 1]
      const moved =
        !last ||
        Math.abs(last.lat - nextPt.lat) > 0.0002 ||
        Math.abs(last.lon - nextPt.lon) > 0.0002
      const updated = moved ? [...prev, nextPt].slice(-MAX_TRACK_POINTS) : prev
      liveTrackHistory.set(ac.icao24, updated)

      return {
        ...ac,
        track: updated.length >= 2 ? updated : undefined
      }
    })

    // Prune stale aircraft that left the study window
    for (const key of liveTrackHistory.keys()) {
      if (!activeIds.has(key)) {
        const pts = liveTrackHistory.get(key) ?? []
        const latest = pts[pts.length - 1]
        if (!latest?.timestampMs || nowMs - latest.timestampMs > TRACK_TTL_MS) {
          liveTrackHistory.delete(key)
        }
      }
    }

    return enriched
  }

  async function refreshAircraft(opts: { silent?: boolean } = {}): Promise<void> {
    if (isAircraftRefreshing.value) return
    isAircraftRefreshing.value = true

    if (!opts.silent) {
      aircraftStatus.value = 'loading'
    }
    aircraftError.value = null

    try {
      const result = await fetchOpenSkyAircraft({
        fetchImpl: options.fetchImpl
      })
      const nowMs = result.timeSec ? result.timeSec * 1000 : Date.now()
      const enriched = mergeLiveTracks(result.aircraft, nowMs)

      aircraftSource.value = 'live'
      fallbackActive.value = false
      aircraftError.value = null
      aircraft.value = enriched
      aircraftLastUpdated.value = formatClockLabel(new Date(nowMs))
      aircraftStatus.value = enriched.length > 0 ? 'ready' : 'empty'
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'OpenSky Network could not be reached.'
      loadBundledSample(message)
    } finally {
      isAircraftRefreshing.value = false
    }
  }

  async function refreshWeather(opts: { silent?: boolean } = {}): Promise<void> {
    if (isWeatherRefreshing.value) return
    isWeatherRefreshing.value = true

    if (!opts.silent) {
      weatherStatus.value = 'loading'
    }
    weatherError.value = null

    try {
      const parsed = await fetchEbbrWeather({
        fetchImpl: options.fetchImpl
      })
      weatherData.value = parsed
      if (!parsed.current && parsed.forecast.length === 0) {
        weatherStatus.value = 'empty'
      } else {
        weatherStatus.value = 'ready'
      }
    } catch (err) {
      weatherError.value =
        err instanceof Error ? err.message : 'Unable to reach Open-Meteo.'
      weatherStatus.value = 'error'
    } finally {
      isWeatherRefreshing.value = false
    }
  }

  function stopPolling(): void {
    if (pollTimerId !== null) {
      globalThis.clearInterval(pollTimerId)
      pollTimerId = null
    }
    pollingEnabled.value = false
  }

  function togglePolling(): void {
    if (pollingEnabled.value) {
      stopPolling()
      return
    }

    pollingEnabled.value = true
    void refreshAircraft({ silent: aircraft.value.length > 0 })
    pollTimerId = globalThis.setInterval(() => {
      void refreshAircraft({ silent: true })
    }, POLL_INTERVAL_MS)
  }

  function switchAircraftSource(target: AircraftDataSource): void {
    if (target === 'sample') {
      stopPolling()
      forcedSample.value = isSampleQueryForced(options.search, options.hash)
      loadBundledSample(null)
      return
    }

    forcedSample.value = false
    void refreshAircraft()
  }

  function handleAircraftRefreshClick(): void {
    if (aircraftSource.value === 'sample' && !fallbackActive.value && forcedSample.value) {
      loadBundledSample(null)
      return
    }
    void refreshAircraft()
  }

  function initialize(): void {
    void refreshWeather()
    if (forcedSample.value) {
      loadBundledSample(null)
    } else {
      void refreshAircraft()
    }
  }

  if (options.autoLoad !== false) {
    onMounted(() => {
      initialize()
    })
  }

  onBeforeUnmount(() => {
    stopPolling()
  })

  return {
    // Aircraft
    aircraftStatus,
    aircraftSource,
    forcedSample,
    fallbackActive,
    pollingEnabled,
    isAircraftRefreshing,
    aircraftError,
    aircraftLastUpdated,
    aircraft,
    selectedIcao24,
    dataSourceLabel,
    // Weather
    weatherStatus,
    weatherData,
    weatherError,
    isWeatherRefreshing,
    activeRunwayGroup,
    // Actions
    initialize,
    refreshAircraft,
    refreshWeather,
    togglePolling,
    stopPolling,
    switchAircraftSource,
    handleAircraftRefreshClick
  }
}
