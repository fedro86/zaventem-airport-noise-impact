<script setup lang="ts">
/**
 * VIEW (layer 5) — the noise dashboard: one map of the relative noise field around EBBR, with a
 * panel for the aircraft (OpenSky, or the bundled sample when it can't be reached or with
 * `?sample=1`), the wind now with its runway hint, the next days, and the placeholder levels.
 * Wires the services through useLoad; every block shows loading, error, empty and ready with
 * PanelState, and a failure stays in its block: the map keeps working.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
import NoiseMap, { type MapAircraft, type MapField } from '@/components/NoiseMap.vue'
import ForecastBoard from '@/patterns/ForecastBoard.vue'
import NoiseLegend, { type TrafficSource } from '@/patterns/NoiseLegend.vue'
import NoiseTable from '@/patterns/NoiseTable.vue'
import PanelState from '@/patterns/PanelState.vue'
import WindReport from '@/patterns/WindReport.vue'
import { useLoad } from '@/composables/useLoad'
import { useTheme } from '@/composables/useTheme'
import { POLL_S, type Aircraft } from '@/domain/aircraft'
import { SAMPLE_AIRCRAFT } from '@/domain/aircraftSample'
import {
  AIRPORT_TIME_ZONE,
  EBBR,
  MAP_ZOOM,
  REFERENCE_OUTLINES,
  STUDY_BOUNDS,
} from '@/domain/airport'
import { densityGrid, kernelWeight, noiseSources, rampLevel } from '@/domain/noiseField'
import { CATEGORY_LEVELS, TYPE_LEVELS, UNKNOWN_DB, noiseLevelDb } from '@/domain/noiseLevels'
import { FORECAST_DAYS, type Weather } from '@/domain/weather'
import { describeHttpError } from '@/services/http'
import { fetchWeather } from '@/services/openMeteo'
import { fetchTraffic, type TrafficSnapshot } from '@/services/opensky'

/** Grid of the noise field over the study window (about 250 m cells). */
const FIELD_COLS = 256
const FIELD_ROWS = 224

const route = useRoute()
const { theme } = useTheme()

/** `?sample=1` forces the sample; read in the hash route and in the page URL alike. */
const sampleForced =
  route.query.sample === '1' ||
  (typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('sample') === '1')

const traffic = useLoad<TrafficSnapshot>(
  (signal) =>
    sampleForced
      ? Promise.resolve({ timeS: 0, aircraft: [...SAMPLE_AIRCRAFT] })
      : fetchTraffic({ signal }),
  { isEmpty: (snapshot) => snapshot.aircraft.length === 0 },
)
const weather = useLoad<Weather>((signal) => fetchWeather({ signal }), {
  isEmpty: (w) => w.current === null && w.days.length === 0,
})

/** Live OpenSky data, or the sample when it was forced or OpenSky failed with nothing shown. */
const source = computed<TrafficSource>(() => {
  if (sampleForced || traffic.state.value === 'error') return 'sample'
  return traffic.data.value ? 'live' : 'none'
})
const aircraft = computed<readonly Aircraft[]>(() =>
  source.value === 'sample' ? SAMPLE_AIRCRAFT : (traffic.data.value?.aircraft ?? []),
)

const field = computed<MapField | null>(() => {
  const grid = densityGrid(noiseSources(aircraft.value), STUDY_BOUNDS, FIELD_COLS, FIELD_ROWS)
  if (grid.max <= 0) return null
  return {
    cols: grid.cols,
    rows: grid.rows,
    levels: Array.from(grid.values, (v) => rampLevel(v, grid.max)),
  }
})

const altitudeText = (plane: Aircraft) =>
  plane.onGround
    ? 'on the ground'
    : plane.altitudeM === null
      ? 'altitude unknown'
      : `${Math.round(plane.altitudeM)} m`

const name = (plane: Aircraft) => plane.callsign ?? plane.icao24

const mapAircraft = computed<MapAircraft[]>(() =>
  aircraft.value.map((plane) => ({
    id: plane.icao24,
    lat: plane.lat,
    lon: plane.lon,
    headingDeg: plane.headingDeg,
    onGround: plane.onGround,
    label: `${name(plane)}, ${plane.typeCode ?? 'type unknown'}, ${altitudeText(plane)}`,
  })),
)

/** The aircraft weighing most in the field right now. */
const loudest = computed(() =>
  aircraft.value
    .map((plane) => {
      const db = noiseLevelDb(plane.typeCode, plane.category)
      const altitude = plane.onGround ? 0 : plane.altitudeM
      return { plane, db, weight: altitude === null ? 0 : kernelWeight(db, altitude) }
    })
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5),
)

const updatedAt = computed(() => {
  const time = traffic.data.value?.timeS
  if (!time) return null
  return new Date(time * 1000).toLocaleTimeString('en-GB', { timeZone: AIRPORT_TIME_ZONE })
})

const trafficError = computed(() => describeHttpError(traffic.error.value))
const weatherError = computed(() => describeHttpError(weather.error.value))

/** The wind block and the forecast block share one request but show their own state. */
const windPanel = computed(() => {
  const panel = weather.panel.value
  return panel.state === 'ready' && !weather.data.value?.current
    ? { ...panel, state: 'empty' as const }
    : panel
})
const daysPanel = computed(() => {
  const panel = weather.panel.value
  return panel.state === 'ready' && !weather.data.value?.days.length
    ? { ...panel, state: 'empty' as const }
    : panel
})

/** Live updates are opt-in. */
const polling = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
watch(polling, (on) => {
  clearInterval(timer)
  timer = on ? setInterval(() => void traffic.reload(), POLL_S * 1000) : undefined
  if (on) void traffic.reload()
})
onBeforeUnmount(() => clearInterval(timer))

const tilesFailing = ref(false)

const levelTypes = Object.values(TYPE_LEVELS)
const levelCategories = Object.values(CATEGORY_LEVELS)
</script>

<template>
  <CanvasLayout class="dashboard">
    <NoiseMap
      :center="EBBR"
      :zoom="MAP_ZOOM"
      :bounds="STUDY_BOUNDS"
      :airport="{ lat: EBBR.lat, lon: EBBR.lon, label: EBBR.icao }"
      :outlines="REFERENCE_OUTLINES"
      :aircraft="mapAircraft"
      :field="field"
      :theme="theme"
      @tile-error="tilesFailing = true"
    />

    <template #overlay>
      <div class="dashboard__overlay">
        <NoiseLegend :source="source" :count="aircraft.length" />
        <p v-if="tilesFailing" class="dashboard__tiles" role="status">
          Some map tiles did not load. The noise field and the aircraft still show.
        </p>
      </div>
    </template>

    <template #panel>
      <div class="dashboard__panel">
        <section class="dashboard__block" aria-labelledby="traffic-title">
          <header class="dashboard__head">
            <h2 id="traffic-title">Aircraft</h2>
            <UButton
              v-if="!sampleForced"
              size="sm"
              color="neutral"
              variant="ghost"
              icon="i-lucide-rotate-cw"
              :loading="traffic.refreshing.value"
              @click="traffic.reload"
            >
              Refresh
            </UButton>
          </header>
          <USwitch
            v-if="!sampleForced"
            v-model="polling"
            :label="`Live updates every ${POLL_S} s`"
            description="Off by default: each update is one OpenSky request."
          />
          <p v-else class="dashboard__note">
            Showing the bundled sample (the page was opened with ?sample=1).
          </p>
          <PanelState
            v-bind="traffic.panel.value"
            loading-title="Asking OpenSky for aircraft around Brussels…"
            empty-icon="i-lucide-plane"
            empty-title="No aircraft in the study window"
            empty-description="Nothing is flying near Brussels right now, or OpenSky has no data for the area. Refresh in a minute."
            :error-title="`OpenSky can't be reached: ${trafficError.title.toLowerCase()}`"
            :error-description="`${trafficError.description} The map shows the bundled sample of ${SAMPLE_AIRCRAFT.length} aircraft meanwhile.`"
            :retryable="true"
            stale-title="Couldn't update from OpenSky: showing the last positions"
            @retry="traffic.reload"
          >
            <p class="dashboard__note">
              {{ aircraft.length }} aircraft in the study window<template v-if="updatedAt">
                at {{ updatedAt }}</template
              >.
            </p>
            <h3 class="dashboard__subtitle">Weighing most in the field</h3>
            <ol class="dashboard__loudest">
              <li v-for="entry in loudest" :key="entry.plane.icao24">
                <span class="dashboard__callsign">{{ name(entry.plane) }}</span>
                <span>{{ entry.plane.typeCode ?? `cat. ${entry.plane.category ?? '?'}` }}</span>
                <span>{{ altitudeText(entry.plane) }}</span>
                <span>{{ entry.db }} dB(A)</span>
              </li>
            </ol>
          </PanelState>
        </section>

        <section class="dashboard__block" aria-labelledby="wind-title">
          <header class="dashboard__head">
            <h2 id="wind-title">Wind at EBBR</h2>
            <UButton
              size="sm"
              color="neutral"
              variant="ghost"
              icon="i-lucide-rotate-cw"
              :loading="weather.refreshing.value"
              @click="weather.reload"
            >
              Refresh
            </UButton>
          </header>
          <PanelState
            v-bind="windPanel"
            loading-title="Reading the wind at the airport…"
            empty-icon="i-lucide-wind"
            empty-title="No current wind in the answer"
            empty-description="Open-Meteo answered without current conditions. Refresh to ask again."
            :error-title="`Weather unavailable: ${weatherError.title.toLowerCase()}`"
            :error-description="weatherError.description"
            :retryable="true"
            @retry="weather.reload"
          >
            <WindReport v-if="weather.data.value?.current" :wind="weather.data.value.current" />
          </PanelState>
        </section>

        <section class="dashboard__block" aria-labelledby="days-title">
          <h2 id="days-title">Next {{ FORECAST_DAYS }} days</h2>
          <PanelState
            v-bind="daysPanel"
            loading-title="Loading the forecast…"
            empty-icon="i-lucide-calendar-x"
            empty-title="No forecast days in the answer"
            empty-description="Open-Meteo answered without the coming days. Refresh to ask again."
            :error-title="`Forecast unavailable: ${weatherError.title.toLowerCase()}`"
            :error-description="weatherError.description"
            :retryable="true"
            @retry="weather.reload"
          >
            <ForecastBoard :days="weather.data.value?.days ?? []" />
            <p class="dashboard__note">
              Dominant wind, strongest wind and gust (kt), precipitation, and the runway the wind
              alone would hint.
            </p>
          </PanelState>
        </section>

        <section class="dashboard__block" aria-labelledby="levels-title">
          <details class="dashboard__details">
            <summary>
              <h2 id="levels-title">Placeholder noise levels</h2>
            </summary>
            <NoiseTable
              :types="levelTypes"
              :categories="levelCategories"
              :unknown-db="UNKNOWN_DB"
            />
          </details>
        </section>

        <p class="dashboard__credits">
          Aircraft: OpenSky Network. Weather: Open-Meteo. Map: Esri. A relative picture for
          comparing places and moments, not an official noise measurement.
        </p>
      </div>
    </template>
  </CanvasLayout>
</template>

<style scoped>
.dashboard {
  height: 100%;
}
.dashboard__overlay {
  position: absolute;
  bottom: var(--space-6);
  left: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  align-items: flex-start;
  z-index: var(--z-overlay);
}
/* On a phone, clear the two-line attribution. */
@container (max-width: 480px) {
  .dashboard__overlay {
    bottom: var(--space-12);
  }
}
.dashboard__tiles {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-warning-text);
  font-size: var(--text-xs);
}
.dashboard__panel {
  display: flex;
  flex-direction: column;
}
.dashboard__block {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.dashboard__block h2 {
  margin: 0;
  font-size: var(--text-lg);
}
.dashboard__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.dashboard__note {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.dashboard__subtitle {
  margin: var(--space-3) 0 var(--space-1);
  font-size: var(--text-sm);
}
.dashboard__loudest {
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
}
.dashboard__loudest li {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.8fr) minmax(0, 1.2fr) auto;
  gap: var(--space-2);
  padding: var(--space-1) 0;
  border-bottom: 1px solid var(--color-border);
}
.dashboard__callsign {
  font-weight: var(--weight-bold);
}
.dashboard__details summary {
  cursor: pointer;
  list-style-position: inside;
}
.dashboard__details summary h2 {
  display: inline;
}
.dashboard__details[open] summary {
  margin-bottom: var(--space-3);
}
.dashboard__details summary:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
.dashboard__credits {
  margin: 0;
  padding: var(--space-4);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
