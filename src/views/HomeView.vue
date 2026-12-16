<script setup lang="ts">
/**
 * VIEW (layer 5) — the noise dashboard: the map fills the canvas, the panel holds the traffic
 * source, the wind now, the next three days and the placeholder levels.
 * Wires the services (OpenSky, Open-Meteo) through useLoad into PanelState, and the traffic,
 * live or sample, through the one noise path (domain/noiseField.ts) into the map.
 * Each panel keeps its own states: a failure stays inside the panel that shows it, and the map
 * keeps working on whatever traffic there is.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
import NoiseMap from '@/components/NoiseMap.vue'
import PanelState from '@/patterns/PanelState.vue'
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import TrafficStatus, { type SampleReason, type TrafficSource } from '@/patterns/TrafficStatus.vue'
import WindNow from '@/patterns/WindNow.vue'
import ForecastDays from '@/patterns/ForecastDays.vue'
import NoiseTable from '@/patterns/NoiseTable.vue'
import { useLoad } from '@/composables/useLoad'
import type { Aircraft } from '@/domain/aircraft'
import {
  EBBR,
  EBBR_TIME_ZONE,
  MAP_START_ZOOM,
  REFERENCE_AREAS,
  STUDY_WINDOW,
} from '@/domain/airport'
import { CATEGORY_LEVELS, TYPE_LEVELS } from '@/domain/noiseLevels'
import { FIELD_GRID, aircraftSamples, densityField } from '@/domain/noiseField'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleTraffic'
import type { Weather } from '@/domain/weather'
import { HttpError, describeHttpError } from '@/services/http'
import { fetchTraffic } from '@/services/opensky'
import { fetchWeather } from '@/services/openMeteo'

const POLL_SECONDS = 30

const route = useRoute()

/** `?sample=1` forces the sample, before the hash (`/?sample=1#/`) or in the route's query. */
const forceSample =
  route.query.sample === '1' || new URLSearchParams(window.location.search).get('sample') === '1'

interface Traffic {
  source: TrafficSource
  reason: SampleReason | null
  detail: string | null
  aircraft: readonly Aircraft[]
  /** OpenSky's snapshot time, Unix seconds. */
  time: number | null
}

const sample = (reason: SampleReason, detail: string | null = null): Traffic => ({
  source: 'sample',
  reason,
  detail,
  aircraft: SAMPLE_AIRCRAFT,
  time: null,
})

/** Live positions, or the sample with the reason: OpenSky failing never empties the map. */
async function loadTraffic(signal: AbortSignal): Promise<Traffic> {
  if (forceSample) return sample('forced')
  try {
    const snapshot = await fetchTraffic({ signal })
    return { source: 'live', reason: null, detail: null, ...snapshot }
  } catch (error) {
    if (error instanceof HttpError && error.kind === 'aborted') throw error
    return sample('unreachable', describeHttpError(error).title + '.')
  }
}

const traffic = useLoad(loadTraffic, { isEmpty: (t) => t.aircraft.length === 0 })
const weather = useLoad<Weather>((signal) => fetchWeather({ signal }), {
  isEmpty: (w) => w.current === null && w.days.length === 0,
})

// ── Polling: opt-in, every 30 s ─────────────────────────────────────────────
const polling = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
watch(polling, (on) => {
  clearInterval(timer)
  timer = on ? setInterval(() => void traffic.reload(), POLL_SECONDS * 1000) : undefined
})
onBeforeUnmount(() => clearInterval(timer))

// ── The noise field: the same path for live and sample traffic ──────────────
const aircraft = computed(() => traffic.data.value?.aircraft ?? [])
const field = computed(() =>
  densityField(
    aircraft.value.flatMap(aircraftSamples),
    STUDY_WINDOW,
    FIELD_GRID.cols,
    FIELD_GRID.rows,
  ),
)

const updated = computed(() => {
  const time = traffic.data.value?.time
  if (!time) return null
  return new Date(time * 1000).toLocaleTimeString('en-GB', { timeZone: EBBR_TIME_ZONE })
})

// ── Weather: one request, two panels with their own empty states ─────────────
const weatherError = computed(() => describeHttpError(weather.error.value))
const windPanel = computed(() => ({
  ...weather.panel.value,
  state:
    weather.state.value === 'ready' && !weather.data.value?.current
      ? ('empty' as const)
      : weather.state.value,
}))
const forecastPanel = computed(() => ({
  ...weather.panel.value,
  state:
    weather.state.value === 'ready' && !weather.data.value?.days.length
      ? ('empty' as const)
      : weather.state.value,
}))
</script>

<template>
  <CanvasLayout>
    <NoiseMap
      :center="EBBR"
      :zoom="MAP_START_ZOOM"
      :field="field"
      :aircraft="aircraft"
      :references="REFERENCE_AREAS"
      label="Map of aircraft noise around Brussels Airport"
    />

    <template #overlay>
      <NoiseLegend
        class="noise-view__legend"
        :aircraft-count="aircraft.length"
        :source="traffic.data.value?.source ?? 'live'"
      />
    </template>

    <template #panel>
      <div class="noise-view__panel">
        <header class="noise-view__intro">
          <h1 class="noise-view__title">Aircraft noise around Brussels Airport</h1>
          <p class="noise-view__lead">
            Where traffic near EBBR is loudest right now, and which way the wind will send the
            departures. A relative picture from aircraft positions and placeholder levels, not a
            measured or regulatory noise contour.
          </p>
        </header>

        <section class="noise-view__section" aria-labelledby="traffic-heading">
          <h2 id="traffic-heading" class="noise-view__heading">Traffic</h2>
          <PanelState
            v-bind="traffic.panel.value"
            loading-title="Asking OpenSky for aircraft around Brussels…"
            empty-icon="i-lucide-plane"
            empty-title="No aircraft in the study window right now"
            empty-description="The map stays empty until traffic shows up. Ask again, or turn on updates."
            empty-action-label="Ask again"
            :error-title="describeHttpError(traffic.error.value).title"
            :error-description="describeHttpError(traffic.error.value).description"
            @retry="traffic.reload"
            @action="traffic.reload"
          >
            <TrafficStatus
              v-if="traffic.data.value"
              v-model:polling="polling"
              :source="traffic.data.value.source"
              :reason="traffic.data.value.reason"
              :detail="traffic.data.value.detail"
              :count="aircraft.length"
              :updated="updated"
              :poll-seconds="POLL_SECONDS"
              :busy="traffic.refreshing.value"
              @refresh="traffic.reload"
            />
          </PanelState>
        </section>

        <section class="noise-view__section" aria-labelledby="wind-heading">
          <div class="noise-view__heading-row">
            <h2 id="wind-heading" class="noise-view__heading">Wind at EBBR now</h2>
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-lucide-refresh-cw"
              :loading="weather.refreshing.value"
              @click="weather.reload"
            >
              Refresh weather
            </UButton>
          </div>
          <PanelState
            v-bind="windPanel"
            loading-title="Reading the wind at Brussels Airport…"
            empty-icon="i-lucide-wind"
            empty-title="No current wind in the forecast"
            empty-description="Open-Meteo answered without a current report. Refresh in a few minutes."
            :error-title="`Weather unavailable: ${weatherError.title.toLowerCase()}`"
            :error-description="weatherError.description"
            @retry="weather.reload"
          >
            <WindNow v-if="weather.data.value?.current" :wind="weather.data.value.current" />
          </PanelState>
        </section>

        <section class="noise-view__section" aria-labelledby="days-heading">
          <h2 id="days-heading" class="noise-view__heading">Next three days</h2>
          <PanelState
            v-bind="forecastPanel"
            loading-title="Loading the forecast…"
            empty-icon="i-lucide-calendar-x"
            empty-title="No forecast days after today"
            empty-description="Open-Meteo answered without the coming days. Refresh in a few minutes."
            :error-title="`Forecast unavailable: ${weatherError.title.toLowerCase()}`"
            :error-description="weatherError.description"
            @retry="weather.reload"
          >
            <ForecastDays v-if="weather.data.value" :days="weather.data.value.days" />
          </PanelState>
          <p class="noise-view__fine">
            Runway tags are a wind-only hint: 25 is kept up to 5 kt of tailwind unless another
            runway has more than 2 kt of extra headwind; under 3 kt it stays 25.
          </p>
        </section>

        <section class="noise-view__section" aria-labelledby="levels-heading">
          <h2 id="levels-heading" class="noise-view__heading">Placeholder noise levels</h2>
          <NoiseTable :categories="CATEGORY_LEVELS" :types="TYPE_LEVELS" />
        </section>

        <footer class="noise-view__fine">
          Aircraft: OpenSky Network. Weather: Open-Meteo. Map: Esri. Reference edges are
          approximate.
        </footer>
      </div>
    </template>
  </CanvasLayout>
</template>

<style scoped>
.noise-view__legend {
  position: absolute;
  bottom: var(--space-8);
  left: var(--space-3);
}
/* On a phone: top right, clear of the zoom buttons and the attribution. */
@container (max-width: 768px) {
  .noise-view__legend {
    top: var(--space-3);
    right: var(--space-3);
    bottom: auto;
    left: auto;
  }
}
.noise-view__panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--space-4);
}
.noise-view__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.noise-view__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: var(--text-xl);
  font-weight: var(--weight-heading);
  line-height: 1.2;
}
.noise-view__lead {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.noise-view__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}
.noise-view__heading-row {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: space-between;
}
.noise-view__heading {
  margin: 0;
  font-family: var(--font-heading);
  font-size: var(--text-base);
  font-weight: var(--weight-heading);
}
.noise-view__fine {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
