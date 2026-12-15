<script setup lang="ts">
/**
 * VIEW (layer 5) — Zaventem (EBBR) aircraft noise & wind dashboard.
 * Wires OpenSky Network (`states/all`), Open-Meteo wind/forecast, bundled sample fallback,
 * `?sample=1` query handling, opt-in 30s polling, and theme toggle into CanvasLayout.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
import NoiseMap from '@/components/NoiseMap.vue'
import NoiseLegend from '@/components/NoiseLegend.vue'
import WindPanel from '@/patterns/WindPanel.vue'
import TrafficPanel from '@/patterns/TrafficPanel.vue'
import { useTheme } from '@/composables/useTheme'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleAircraft'
import type {
  AircraftState,
  AircraftTrackPoint,
  PanelStatus,
  RunwayGroup,
  TrafficSource,
  WeatherPayload,
} from '@/domain/types'
import { fetchOpenSkyAircraft, mergeAircraftTracks } from '@/services/opensky'
import { fetchEbbrWeather } from '@/services/openmeteo'

const POLL_INTERVAL_MS = 30_000

const props = withDefaults(
  defineProps<{
    /** Optional override for tests; defaults to inspecting `?sample=1` in URL/route. */
    forceSample?: boolean
  }>(),
  {
    forceSample: undefined,
  },
)

const isDev = import.meta.env.DEV
const { theme, toggleTheme } = useTheme()

// Safe router access (supports standalone component mounting in unit tests)
let routeQuerySample = false
let pushDesignBoard: (() => void) | null = null
try {
  const route = useRoute()
  const router = useRouter()
  routeQuerySample = route?.query?.sample === '1'
  pushDesignBoard = () => void router.push('/design-system')
} catch {
  routeQuerySample = false
}

function readWindowSampleParam(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return new URLSearchParams(window.location.search).get('sample') === '1'
  } catch {
    return false
  }
}

const forcedSample = computed(
  () => props.forceSample ?? (routeQuerySample || readWindowSampleParam()),
)

// Weather panel state (isolated from map & aircraft state)
const weatherStatus = ref<PanelStatus>('loading')
const weather = ref<WeatherPayload | null>(null)
const weatherError = ref<string | null>(null)
const weatherRefreshing = ref(false)

// Aircraft & noise field state (isolated from weather state)
const trafficStatus = ref<PanelStatus>('loading')
const trafficSource = ref<TrafficSource>('sample')
const aircraft = ref<AircraftState[]>([])
const trafficError = ref<string | null>(null)
const trafficRefreshing = ref(false)
const trafficLastUpdated = ref<string | null>(null)
const pollingEnabled = ref(false)
const selectedIcao24 = ref<string | null>(null)
const legendCollapsed = ref(false)

let trackHistory = new Map<string, AircraftTrackPoint[]>()
let pollTimer: ReturnType<typeof setInterval> | null = null
let weatherController: AbortController | null = null
let trafficController: AbortController | null = null

const activeRunwayGroup = computed<RunwayGroup | null>(
  () => weather.value?.current?.runwayHint.group ?? null,
)
const activeRunwayTag = computed<string | null>(
  () => weather.value?.current?.runwayHint.tag ?? null,
)

function formatLocalClock(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Brussels',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date)
  } catch {
    return date.toISOString().slice(11, 19)
  }
}

async function loadWeather() {
  weatherController?.abort()
  const controller = new AbortController()
  weatherController = controller

  if (weather.value === null) {
    weatherStatus.value = 'loading'
  }
  weatherRefreshing.value = true
  weatherError.value = null

  try {
    const payload = await fetchEbbrWeather({ signal: controller.signal })
    if (controller.signal.aborted) return

    weather.value = payload
    const hasData = payload.current !== null || payload.daily.length > 0
    weatherStatus.value = hasData ? 'ready' : 'empty'
  } catch (error) {
    if (controller.signal.aborted) return
    weatherError.value =
      error instanceof Error ? error.message : 'Unable to fetch wind data from Open-Meteo.'
    weather.value = null
    weatherStatus.value = 'error'
  } finally {
    if (weatherController === controller) {
      weatherRefreshing.value = false
    }
  }
}

function activateSample(reason: string | null = null) {
  trafficController?.abort()
  trafficSource.value = 'sample'
  aircraft.value = SAMPLE_AIRCRAFT
  trafficStatus.value = 'ready'
  trafficError.value = reason
  trafficLastUpdated.value = 'Sample snapshot'
  trafficRefreshing.value = false
}

async function loadLiveTraffic() {
  if (forcedSample.value) {
    activateSample(null)
    return
  }

  trafficController?.abort()
  const controller = new AbortController()
  trafficController = controller

  if (aircraft.value.length === 0) {
    trafficStatus.value = 'loading'
  }
  trafficRefreshing.value = true

  try {
    const result = await fetchOpenSkyAircraft({ signal: controller.signal })
    if (controller.signal.aborted) return

    const merged = mergeAircraftTracks(trackHistory, result.aircraft)
    trackHistory = merged.history
    aircraft.value = merged.aircraft
    trafficSource.value = 'live'
    trafficError.value = null
    trafficStatus.value = merged.aircraft.length > 0 ? 'ready' : 'empty'
    trafficLastUpdated.value = `${formatLocalClock()} CET`
  } catch (error) {
    if (controller.signal.aborted) return
    const reason = error instanceof Error ? error.message : 'OpenSky Network could not be reached.'
    // Resilient fallback: keep the map and noise field informative using bundled sample aircraft
    activateSample(`${reason} Showing bundled Brussels Airport sample aircraft instead.`)
  } finally {
    if (trafficController === controller) {
      trafficRefreshing.value = false
    }
  }
}

function stopPolling() {
  if (pollTimer !== null) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function setPolling(enabled: boolean) {
  if (forcedSample.value) {
    pollingEnabled.value = false
    stopPolling()
    return
  }
  pollingEnabled.value = enabled
  stopPolling()
  if (enabled) {
    void loadLiveTraffic()
    pollTimer = setInterval(() => {
      void loadLiveTraffic()
    }, POLL_INTERVAL_MS)
  }
}

function useSampleManually() {
  pollingEnabled.value = false
  stopPolling()
  activateSample(null)
}

onMounted(() => {
  void loadWeather()
  if (forcedSample.value) {
    activateSample(null)
  } else {
    void loadLiveTraffic()
  }
})

onBeforeUnmount(() => {
  stopPolling()
  weatherController?.abort()
  trafficController?.abort()
})
</script>

<template>
  <CanvasLayout>
    <template #header>
      <div class="dashboard__brand">
        <UIcon name="i-lucide-radar" class="dashboard__brand-icon" />
        <h1 class="dashboard__title">Zaventem Noise</h1>
        <span class="dashboard__icao">EBBR</span>
      </div>

      <div class="dashboard__badges">
        <UBadge v-if="activeRunwayTag" color="primary" variant="soft" size="sm">
          {{ activeRunwayTag }}
        </UBadge>
        <UBadge
          :color="trafficSource === 'live' ? 'success' : 'warning'"
          variant="outline"
          size="sm"
        >
          {{ trafficSource === 'live' ? 'Live' : 'Sample' }}
        </UBadge>
      </div>

      <div class="dashboard__actions">
        <UButton
          v-if="isDev && pushDesignBoard"
          color="neutral"
          variant="ghost"
          size="sm"
          icon="i-lucide-layout-grid"
          aria-label="Open the design board"
          @click="pushDesignBoard()"
        />
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          :icon="theme === 'dark' ? 'i-lucide-moon' : 'i-lucide-sun'"
          :aria-label="`Theme: ${theme}`"
          @click="toggleTheme"
        />
      </div>
    </template>

    <NoiseMap
      :aircraft="aircraft"
      :active-runway-group="activeRunwayGroup"
      :selected-icao24="selectedIcao24"
      @select-aircraft="selectedIcao24 = $event"
    />

    <template #overlay>
      <div class="dashboard__overlay-bottom">
        <div v-if="!legendCollapsed" class="dashboard__legend-wrap">
          <NoiseLegend variant="floating" />
          <UButton
            color="neutral"
            variant="ghost"
            size="xs"
            icon="i-lucide-minimize-2"
            class="dashboard__legend-close"
            aria-label="Hide legend"
            @click="legendCollapsed = true"
          />
        </div>
        <UButton
          v-else
          color="neutral"
          variant="outline"
          size="xs"
          icon="i-lucide-layers"
          class="dashboard__legend-pill"
          @click="legendCollapsed = false"
        >
          Noise legend
        </UButton>
      </div>
    </template>

    <template #panel>
      <div class="dashboard__panel">
        <WindPanel
          :status="weatherStatus"
          :weather="weather"
          :error-message="weatherError"
          :refreshing="weatherRefreshing"
          @refresh="loadWeather"
        />

        <TrafficPanel
          :status="trafficStatus"
          :source="trafficSource"
          :aircraft="aircraft"
          :selected-icao24="selectedIcao24"
          :polling-enabled="pollingEnabled"
          :forced-sample="forcedSample"
          :error-message="trafficError"
          :last-updated="trafficLastUpdated"
          :refreshing="trafficRefreshing"
          @toggle-polling="setPolling"
          @fetch-live="loadLiveTraffic"
          @use-sample="useSampleManually"
          @select-aircraft="selectedIcao24 = $event"
        />
      </div>
    </template>
  </CanvasLayout>
</template>

<style scoped>
.dashboard__brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  flex-shrink: 1;
}
.dashboard__brand-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}
.dashboard__title {
  margin: 0;
  font-size: var(--text-md);
  font-weight: var(--weight-heading);
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dashboard__icao {
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  flex-shrink: 0;
}
.dashboard__badges {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  flex-shrink: 0;
}
.dashboard__actions {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  flex-shrink: 0;
}
.dashboard__overlay-bottom {
  position: absolute;
  left: var(--space-3);
  bottom: var(--space-8);
  max-width: calc(100% - var(--space-6));
}
.dashboard__legend-wrap {
  position: relative;
}
.dashboard__legend-close {
  position: absolute;
  top: var(--space-2);
  right: var(--space-2);
}
.dashboard__legend-pill {
  background: var(--color-bg);
  box-shadow: var(--shadow-md);
}
.dashboard__panel {
  display: flex;
  flex-direction: column;
}

/* --bp-sm: keep the 390px mobile header single-row without overflowing horizontally */
@media (max-width: 640px) {
  .dashboard__icao {
    display: none;
  }
  .dashboard__title {
    font-size: var(--text-sm);
  }
}
</style>
