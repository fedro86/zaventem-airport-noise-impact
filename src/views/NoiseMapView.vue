<script setup lang="ts">
/**
 * VIEW (layer 5) — the noise map dashboard. Wires OpenSky (or the bundled sample) and
 * Open-Meteo into the map and the panels. Every failure stays in the panel that shows it: the
 * map keeps working. `?sample=1` (before or after the #) forces the sample.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MapDashboardLayout from '@/layouts/MapDashboardLayout.vue'
import NoiseMap, { type MapMarker } from '@/components/NoiseMap.vue'
import type { PanelStatus } from '@/components/PanelFrame.vue'
import WindNowPanel from '@/patterns/WindNowPanel.vue'
import ForecastPanel from '@/patterns/ForecastPanel.vue'
import TrafficPanel, { type TrafficRow } from '@/patterns/TrafficPanel.vue'
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import NoiseLevelTable from '@/patterns/NoiseLevelTable.vue'
import type { Aircraft, TrafficSource } from '@/domain/aircraft'
import { EBBR, HOME_VIEW } from '@/domain/geo'
import { kernelWeight, noiseLevel, noiseSources } from '@/domain/noise'
import { REFERENCE_EDGES } from '@/domain/regions'
import type { WeatherReport } from '@/domain/weather'
import { describeError } from '@/services/http'
import { fetchStates, POLL_INTERVAL_MS } from '@/services/opensky'
import { fetchWeather } from '@/services/openMeteo'
import { sampleAircraft } from '@/services/sampleTraffic'
import { categoryEntries, typeEntries } from '@/views/levelEntries'

const route = useRoute()

/** `?sample=1` in the page URL (/?sample=1#/) or in the hash route (/#/?sample=1). */
const sampleForced = computed(
  () =>
    route.query.sample === '1' || new URLSearchParams(window.location.search).get('sample') === '1',
)

// ---------------------------------------------------------------------------------------------
// Aircraft

const aircraft = ref<Aircraft[]>([])
const trafficStatus = ref<PanelStatus>('loading')
const trafficSource = ref<TrafficSource | null>(null)
const trafficNotice = ref<string | null>(null)
const trafficTime = ref<number | null>(null)
const trafficLoading = ref(false)
const polling = ref(false)
let trafficRequest: AbortController | null = null

function showSample(notice: string) {
  aircraft.value = sampleAircraft()
  trafficSource.value = 'sample'
  trafficNotice.value = notice
  trafficTime.value = Math.floor(Date.now() / 1000)
  trafficStatus.value = 'ready'
}

async function loadTraffic() {
  if (sampleForced.value) {
    showSample('Sample forced by ?sample=1: OpenSky is not queried.')
    return
  }
  if (trafficLoading.value) return
  trafficLoading.value = true
  trafficRequest = new AbortController()
  try {
    const result = await fetchStates({ signal: trafficRequest.signal })
    aircraft.value = result.aircraft
    trafficSource.value = 'live'
    trafficTime.value = result.time
    trafficNotice.value = null
    trafficStatus.value = result.aircraft.length ? 'ready' : 'empty'
  } catch (error) {
    showSample(
      `OpenSky could not be reached (${describeError(error)}). Showing a bundled sample of aircraft instead.`,
    )
  } finally {
    trafficLoading.value = false
    trafficRequest = null
  }
}

let pollTimer: ReturnType<typeof setInterval> | null = null
watch(polling, (on) => {
  if (pollTimer) clearInterval(pollTimer)
  pollTimer = null
  if (on && !sampleForced.value) {
    void loadTraffic()
    pollTimer = setInterval(() => void loadTraffic(), POLL_INTERVAL_MS)
  }
})

const sources = computed(() => noiseSources(aircraft.value))

function altitudeText(plane: Aircraft): string {
  if (plane.onGround) return 'on ground'
  if (plane.altitudeM === null) return 'altitude unknown'
  return `${Math.round(plane.altitudeM).toLocaleString('en-GB')} m`
}

const markers = computed<MapMarker[]>(() =>
  aircraft.value.map((plane) => {
    const level = noiseLevel(plane)
    const name = plane.callsign ?? plane.icao24.toUpperCase()
    const db = level ? ` · ${level.db} dB(A)*` : ''
    return {
      id: plane.icao24,
      lat: plane.lat,
      lon: plane.lon,
      headingDeg: plane.trackDeg,
      onGround: plane.onGround,
      label: `${name} · ${altitudeText(plane)}${db}`,
    }
  }),
)

const loudest = computed<TrafficRow[]>(() =>
  aircraft.value
    .flatMap((plane) => {
      const level = noiseLevel(plane)
      if (!level) return []
      return [{ plane, level, weight: kernelWeight(level.db, plane.altitudeM, plane.onGround) }]
    })
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 6)
    .map(({ plane, level }) => ({
      id: plane.icao24,
      callsign: plane.callsign ?? plane.icao24.toUpperCase(),
      altitude: altitudeText(plane),
      db: level.db,
      basis: level.basis,
    })),
)

// ---------------------------------------------------------------------------------------------
// Weather

const weather = ref<WeatherReport | null>(null)
const weatherError = ref<string | null>(null)
const weatherLoading = ref(false)

async function loadWeather() {
  if (weatherLoading.value) return
  weatherLoading.value = true
  try {
    weather.value = await fetchWeather()
    weatherError.value = null
  } catch (error) {
    weatherError.value = describeError(error)
  } finally {
    weatherLoading.value = false
  }
}

function panelStatus(hasData: boolean): PanelStatus {
  if (weatherError.value) return 'error'
  if (!weather.value) return 'loading'
  return hasData ? 'ready' : 'empty'
}
const windStatus = computed(() => panelStatus(Boolean(weather.value?.current)))
const forecastStatus = computed(() => panelStatus(Boolean(weather.value?.days.length)))

// ---------------------------------------------------------------------------------------------

onMounted(() => {
  void loadWeather()
  void loadTraffic()
})

onBeforeUnmount(() => {
  if (pollTimer) clearInterval(pollTimer)
  trafficRequest?.abort()
})

const mapStatus = computed(() => {
  if (trafficStatus.value === 'loading') return 'Loading aircraft…'
  if (trafficSource.value === 'sample') return 'Sample aircraft, not live'
  if (trafficStatus.value === 'empty') return 'No aircraft in the window'
  return null
})
</script>

<template>
  <MapDashboardLayout>
    <template #map>
      <NoiseMap
        :center="EBBR"
        :zoom="11"
        :bounds="HOME_VIEW"
        :sources="sources"
        :markers="markers"
        :edges="REFERENCE_EDGES"
        :airport="EBBR"
      />
    </template>
    <template v-if="mapStatus" #status>
      <UBadge
        :color="trafficSource === 'sample' ? 'warning' : 'neutral'"
        variant="solid"
        :icon="trafficStatus === 'loading' ? 'i-lucide-loader' : 'i-lucide-info'"
        data-testid="map-status"
      >
        {{ mapStatus }}
      </UBadge>
    </template>
    <template #overlay>
      <NoiseLegend compact />
    </template>

    <WindNowPanel
      :status="windStatus"
      :wind="weather?.current ?? null"
      :error-message="weatherError ?? undefined"
      :refreshing="weatherLoading"
      @refresh="loadWeather"
    />
    <ForecastPanel
      :status="forecastStatus"
      :days="weather?.days ?? []"
      :error-message="weatherError ?? undefined"
      @retry="loadWeather"
    />
    <TrafficPanel
      v-model:polling="polling"
      :status="trafficStatus"
      :source="trafficSource"
      :notice="trafficNotice"
      :count="aircraft.length"
      :updated-at="trafficTime"
      :rows="loudest"
      :refreshing="trafficLoading"
      :polling-disabled="sampleForced"
      @refresh="loadTraffic"
    />
    <section class="about" aria-label="About the noise field">
      <NoiseLegend />
      <details class="about__levels">
        <summary>Placeholder noise levels (not measurements)</summary>
        <NoiseLevelTable :categories="categoryEntries" :types="typeEntries" />
      </details>
    </section>
  </MapDashboardLayout>
</template>

<style scoped>
.about {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}
.about__levels summary {
  cursor: pointer;
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  margin-bottom: var(--space-3);
}
</style>
