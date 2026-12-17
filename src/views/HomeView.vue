<script setup lang="ts">
/**
 * VIEW (layer 5) — the noise dashboard: the map fills the page; the wind now, the next days with
 * the runway hint, the aircraft and the levels table float over it as cards (below it on a
 * phone). Wires Open-Meteo (on load and on Refresh), OpenSky (on load, polling opt-in, the
 * bundled sample when it can't be reached or with `?sample=1`) and the relative noise field.
 * Every failure stays in the card that shows it; the map keeps working.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
import NoiseMap, { type MapMark } from '@/components/NoiseMap.vue'
import PanelState, { type PanelStateValue } from '@/patterns/PanelState.vue'
import WindNow from '@/patterns/WindNow.vue'
import ForecastDays from '@/patterns/ForecastDays.vue'
import AircraftList, { type AircraftRow } from '@/patterns/AircraftList.vue'
import NoiseLevels from '@/patterns/NoiseLevels.vue'
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import { useLoad } from '@/composables/useLoad'
import { useTheme } from '@/composables/useTheme'
import {
  EBBR,
  FORECAST_DAYS,
  MAP_ZOOM,
  POLL_INTERVAL_S,
  REFERENCE_AREAS,
  STUDY_WINDOW,
} from '@/domain/airport'
import { CATEGORY_LEVELS, TYPE_LEVELS, UNKNOWN_DB, noiseLevelDb } from '@/domain/noiseLevel'
import {
  FIELD_COLS,
  FIELD_ROWS,
  densityGrid,
  kernelPoints,
  kernelWeight,
} from '@/domain/noiseField'
import type { Aircraft } from '@/domain/traffic'
import { SAMPLE_AIRCRAFT } from '@/services/aircraftSample'
import { HttpError, describeHttpError } from '@/services/http'
import { fetchWeather } from '@/services/openMeteo'
import { fetchAircraft } from '@/services/openSky'

const route = useRoute()
const { theme } = useTheme()

// ---- Weather (Open-Meteo): one request for both cards.

const weather = useLoad((signal) => fetchWeather({ signal }), {
  isEmpty: (data) => data.now === null && data.days.length === 0,
})
const weatherError = computed(() => describeHttpError(weather.error.value))
/** One card's state: the load's, or `empty` when its own part of the answer is missing. */
function partState(present: boolean): PanelStateValue {
  const state = weather.state.value
  return state === 'ready' && !present ? 'empty' : state
}
const windPanel = computed(() => ({
  ...weather.panel.value,
  state: partState(weather.data.value?.now != null),
}))
const daysPanel = computed(() => ({
  ...weather.panel.value,
  state: partState((weather.data.value?.days.length ?? 0) > 0),
}))

// ---- Aircraft (OpenSky, or the bundled sample).

const inAddress =
  (window.location.search + window.location.hash).match(/[?&]sample=1(&|$)/) !== null
/** `?sample=1` forces the sample; so does "Show the sample" when the window is empty. */
const sampleMode = ref(route.query.sample === '1' || inAddress)
const sampleForced = computed(() => route.query.sample === '1' || inAddress)

interface Traffic {
  source: 'live' | 'sample'
  aircraft: readonly Aircraft[]
  reason: string | null
}

function whyNoLive(error: unknown): string {
  const kind = error instanceof HttpError ? error.kind : 'network'
  const why =
    kind === 'timeout'
      ? 'it did not answer in time'
      : kind === 'invalid'
        ? 'its answer could not be read'
        : kind === 'http' && error instanceof HttpError
          ? error.status === 429
            ? 'its request limit is reached'
            : `it answered ${error.status}`
          : 'the browser could not reach it'
  return `OpenSky couldn’t be reached (${why}): showing a bundled sample.`
}

const traffic = useLoad(
  async (signal): Promise<Traffic> => {
    if (sampleMode.value)
      return {
        source: 'sample',
        aircraft: SAMPLE_AIRCRAFT,
        reason: sampleForced.value
          ? 'Sample asked for in the address (sample=1).'
          : 'Sample shown on request.',
      }
    try {
      return { source: 'live', aircraft: await fetchAircraft({ signal }), reason: null }
    } catch (error) {
      if (error instanceof HttpError && error.kind === 'aborted') throw error
      // While following live traffic, a failed poll keeps the last live picture (stale).
      if (traffic.data.value?.source === 'live') throw error
      return { source: 'sample', aircraft: SAMPLE_AIRCRAFT, reason: whyNoLive(error) }
    }
  },
  { isEmpty: (data) => data.aircraft.length === 0 },
)
const trafficError = computed(() => describeHttpError(traffic.error.value))

function showSample() {
  sampleMode.value = true
  void traffic.reload()
}
function tryLive() {
  sampleMode.value = false
  void traffic.reload()
}

const polling = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
watch(polling, (on) => {
  clearInterval(timer)
  timer = undefined
  if (!on) return
  sampleMode.value = false
  void traffic.reload()
  timer = setInterval(() => void traffic.reload(), POLL_INTERVAL_S * 1000)
})
onBeforeUnmount(() => clearInterval(timer))

// ---- The noise field: the same path for live positions and the sample.

const levelled = computed(() =>
  (traffic.data.value?.aircraft ?? []).map((aircraft) => ({
    aircraft,
    level: noiseLevelDb(aircraft),
  })),
)
const field = computed(() => {
  if (levelled.value.length === 0) return null
  const points = levelled.value.flatMap(({ aircraft, level }) =>
    kernelPoints({ ...aircraft, db: level.db }),
  )
  return densityGrid(points, STUDY_WINDOW, FIELD_COLS, FIELD_ROWS)
})
const marks = computed<MapMark[]>(() =>
  levelled.value.map(({ aircraft, level }) => ({
    id: aircraft.id,
    lat: aircraft.lat,
    lon: aircraft.lon,
    onGround: aircraft.onGround,
    label: `${aircraft.callsign ?? aircraft.id}${aircraft.typeCode ? ` ${aircraft.typeCode}` : ''}, ${
      aircraft.onGround ? 'on ground' : `${Math.round(aircraft.altitudeM)} m`
    }, ${level.db} dB(A) placeholder`,
  })),
)
const rows = computed<AircraftRow[]>(() =>
  [...levelled.value]
    .sort(
      (a, b) =>
        kernelWeight(b.level.db, b.aircraft.altitudeM) -
        kernelWeight(a.level.db, a.aircraft.altitudeM),
    )
    .map(({ aircraft, level }) => ({
      id: aircraft.id,
      callsign: aircraft.callsign,
      typeCode: aircraft.typeCode,
      altitudeM: aircraft.altitudeM,
      onGround: aircraft.onGround,
      db: level.db,
      levelSource: level.source,
    })),
)

const status = computed(() => {
  if (traffic.state.value === 'loading') return 'Loading aircraft…'
  if (traffic.state.value === 'error') return 'No aircraft: the field is empty'
  const data = traffic.data.value
  if (!data || data.aircraft.length === 0) return 'No aircraft in the window'
  return `${data.source === 'live' ? 'Live' : 'Sample'}: ${data.aircraft.length} aircraft`
})

const tilesFailed = ref(false)
const levelsOpen = ref(false)
</script>

<template>
  <CanvasLayout panel="float">
    <NoiseMap
      :center="EBBR"
      :zoom="MAP_ZOOM"
      :site-label="`${EBBR.code} ${EBBR.name}`"
      :marks="marks"
      :areas="REFERENCE_AREAS"
      :field="field"
      :theme="theme"
      @tileerror="tilesFailed = true"
    />

    <template #overlay>
      <p v-if="tilesFailed" class="home__tiles" role="status">
        Some map tiles didn’t load: the noise field and aircraft still show.
      </p>
      <div class="home__corner">
        <span class="home__status" role="status">{{ status }}</span>
        <div class="home__legend home__wide">
          <NoiseLegend :aircraft-count="levelled.length" />
        </div>
        <UPopover class="home__narrow" :content="{ side: 'top', align: 'start' }">
          <UButton
            class="home__legend-button"
            icon="i-lucide-info"
            label="Legend"
            color="neutral"
            variant="outline"
            size="sm"
          />
          <template #content>
            <div class="home__legend-pop"><NoiseLegend :aircraft-count="levelled.length" /></div>
          </template>
        </UPopover>
      </div>
    </template>

    <template #panel>
      <UCard>
        <template #header>
          <div class="home__card-head">
            <h2>Wind at {{ EBBR.code }}</h2>
            <UButton
              size="xs"
              color="neutral"
              variant="outline"
              icon="i-lucide-refresh-cw"
              label="Refresh"
              :loading="weather.refreshing.value || weather.state.value === 'loading'"
              @click="weather.reload"
            />
          </div>
        </template>
        <PanelState
          v-bind="windPanel"
          loading-title="Loading the wind…"
          empty-icon="i-lucide-wind"
          empty-title="No current wind in the answer"
          empty-description="Open-Meteo answered without a current observation. Refresh to try again."
          :error-title="`Weather: ${weatherError.title}`"
          :error-description="weatherError.description"
          @retry="weather.reload"
        >
          <WindNow v-if="weather.data.value?.now" :wind="weather.data.value.now" />
        </PanelState>
      </UCard>

      <UCard>
        <template #header>
          <h2>Next {{ FORECAST_DAYS }} days</h2>
        </template>
        <PanelState
          v-bind="daysPanel"
          loading-title="Loading the forecast…"
          empty-icon="i-lucide-calendar-x"
          empty-title="No forecast days in the answer"
          empty-description="Open-Meteo answered without hourly wind for the coming days."
          :error-title="`Forecast: ${weatherError.title}`"
          :error-description="weatherError.description"
          @retry="weather.reload"
        >
          <ForecastDays :days="weather.data.value?.days ?? []" />
          <p class="home__note">Runway hint from the wind alone: not a forecast of runway use.</p>
        </PanelState>
      </UCard>

      <UCard>
        <template #header>
          <h2>Aircraft</h2>
        </template>
        <PanelState
          v-bind="traffic.panel.value"
          loading-title="Looking for aircraft…"
          empty-icon="i-lucide-plane"
          empty-title="No aircraft in the study window right now"
          empty-description="OpenSky answered with an empty sky. The bundled sample shows how the field looks."
          empty-action-label="Show the sample"
          :error-title="`Aircraft: ${trafficError.title}`"
          :error-description="trafficError.description"
          @retry="traffic.reload"
          @action="showSample"
        >
          <AircraftList
            v-if="traffic.data.value"
            v-model:polling="polling"
            :rows="rows"
            :source="traffic.data.value.source"
            :sample-reason="traffic.data.value.reason"
            :can-poll="!sampleForced"
            @live="tryLive"
          />
        </PanelState>
      </UCard>

      <UCard>
        <UCollapsible v-model:open="levelsOpen">
          <UButton
            class="home__levels-toggle"
            color="neutral"
            variant="ghost"
            block
            :trailing-icon="levelsOpen ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            label="Placeholder noise levels"
          />
          <template #content>
            <NoiseLevels
              :categories="CATEGORY_LEVELS"
              :types="TYPE_LEVELS"
              :unknown-db="UNKNOWN_DB"
            />
          </template>
        </UCollapsible>
      </UCard>
    </template>
  </CanvasLayout>
</template>

<style scoped>
.home__card-head {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: space-between;
}
h2 {
  margin: 0;
  font-family: var(--font-heading);
  font-size: var(--text-base);
  font-weight: var(--weight-heading);
}
.home__note {
  margin: var(--space-2) 0 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.home__levels-toggle {
  justify-content: space-between;
}
.home__tiles {
  position: absolute;
  top: var(--space-3);
  left: 50%;
  max-width: calc(100% - 2 * var(--space-12));
  margin: 0;
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-surface);
  color: var(--color-warning-text);
  font-size: var(--text-xs);
  transform: translateX(-50%);
}
.home__corner {
  position: absolute;
  left: var(--space-3);
  bottom: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  align-items: flex-start;
}
.home__status {
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-surface);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}
.home__legend {
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}
.home__legend-button {
  background: var(--color-surface);
}
.home__legend-pop {
  padding: var(--space-3);
}

/* --bp-md, CanvasLayout's own breakpoint: the legend from there, a button below it. */
@container (max-width: 768px) {
  .home__wide {
    display: none;
  }
  .home__corner {
    bottom: var(--space-12);
    flex-direction: row;
    align-items: center;
  }
}
@container (min-width: 769px) {
  .home__narrow {
    display: none;
  }
}
</style>
