<script setup lang="ts">
/**
 * VIEW (layer 5) — the noise dashboard, one working surface: the map with the relative noise
 * field and the aircraft, and a panel with the wind at EBBR now, the next days and the runway
 * the wind favours, where the aircraft come from, and the placeholder levels.
 * Wires the services (OpenSky, Open-Meteo), the theme and the router (`?sample=1`). Every
 * request stays inside the panel that shows it: the map keeps working whatever fails.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
import NoiseMap, { type MapAircraft, type MapField } from '@/components/NoiseMap.vue'
import PanelState from '@/patterns/PanelState.vue'
import WindNow from '@/patterns/WindNow.vue'
import ForecastStrips from '@/patterns/ForecastStrips.vue'
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import NoiseTable from '@/patterns/NoiseTable.vue'
import TrafficPanel, { type TrafficRow } from '@/patterns/TrafficPanel.vue'
import { useLoad } from '@/composables/useLoad'
import { useTheme } from '@/composables/useTheme'
import {
  AIRPORT_ICAO,
  AIRPORT_NAME,
  AIRPORT_TIME_ZONE,
  EBBR,
  MAP_ZOOM,
  POLL_INTERVAL_S,
  REFERENCE_OUTLINES,
  STUDY_WINDOW,
} from '@/domain/airport'
import { FIELD_COLS, FIELD_ROWS, densityGrid, emitters, tone } from '@/domain/field'
import { CATEGORY_LEVELS, kernelWeight, noiseLevel } from '@/domain/noise'
import { metresToFeet } from '@/domain/units'
import { FORECAST_DAYS, nextDays } from '@/domain/weather'
import { HttpError, describeHttpError } from '@/services/http'
import { fetchTraffic, sampleTraffic, type Traffic } from '@/services/opensky'
import { fetchWeather } from '@/services/weather'

const route = useRoute()
const router = useRouter()
const { theme } = useTheme()

// ── Aircraft ───────────────────────────────────────────────────────────────

/** `?sample=1` before the hash (`/?sample=1`) or in the route (`/#/?sample=1`). */
const forceSample = computed(
  () =>
    route.query.sample === '1' || new URLSearchParams(window.location.search).get('sample') === '1',
)

interface TrafficResult {
  source: 'live' | 'sample'
  reason: 'forced' | 'unreachable' | null
  problem?: string
  traffic: Traffic
}

/** Live data was shown: a later failure keeps it (stale) instead of swapping in the sample. */
let hadLive = false

const traffic = useLoad<TrafficResult>(
  async (signal) => {
    if (forceSample.value) return { source: 'sample', reason: 'forced', traffic: sampleTraffic() }
    try {
      const live = await fetchTraffic({ signal })
      hadLive = true
      return { source: 'live', reason: null, traffic: live }
    } catch (error) {
      if (hadLive || (error instanceof HttpError && error.kind === 'aborted')) throw error
      return {
        source: 'sample',
        reason: 'unreachable',
        problem: `${describeHttpError(error).title}.`,
        traffic: sampleTraffic(),
      }
    }
  },
  { isEmpty: (result) => result.traffic.aircraft.length === 0 },
)

watch(forceSample, () => {
  hadLive = false
  void traffic.reload()
})

const polling = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
watch(polling, (on) => {
  clearInterval(timer)
  timer = on ? setInterval(() => void traffic.reload(), POLL_INTERVAL_S * 1000) : undefined
})
onBeforeUnmount(() => clearInterval(timer))

const fleet = computed(() =>
  (traffic.data.value?.traffic.aircraft ?? []).map((a) => ({ ...a, level: noiseLevel(a) })),
)

const field = computed<MapField | null>(() => {
  if (!fleet.value.length) return null
  const kernels = fleet.value.flatMap((a) => emitters({ ...a, db: a.level.db }))
  const grid = densityGrid(kernels, STUDY_WINDOW, FIELD_COLS, FIELD_ROWS)
  return { bounds: STUDY_WINDOW, cols: grid.cols, rows: grid.rows, tones: grid.values.map(tone) }
})

const kindOf = (a: (typeof fleet.value)[number]) =>
  a.typeCode ?? CATEGORY_LEVELS.find((c) => c.category === a.category)?.label ?? 'Category unknown'

const altitudeFt = (a: (typeof fleet.value)[number]) =>
  a.altitudeM === null ? null : metresToFeet(a.altitudeM)

const mapAircraft = computed<MapAircraft[]>(() =>
  fleet.value.map((a) => {
    const ft = altitudeFt(a)
    return {
      id: a.icao24,
      lat: a.lat,
      lon: a.lon,
      headingDeg: a.headingDeg,
      onGround: a.onGround,
      label: [
        a.callsign || a.icao24,
        kindOf(a),
        a.onGround ? 'On the ground' : ft === null ? 'Altitude unknown' : `${Math.round(ft)} ft`,
        `${a.level.db} dB(A) placeholder`,
      ].join('\n'),
    }
  }),
)

const loudest = computed<TrafficRow[]>(() =>
  fleet.value
    .map((a) => ({ a, weight: kernelWeight(a.level.db, a.onGround ? 0 : a.altitudeM) }))
    .sort((x, y) => y.weight - x.weight)
    .slice(0, 5)
    .map(({ a }) => ({
      id: a.icao24,
      callsign: a.callsign,
      kind: kindOf(a),
      altitudeFt: altitudeFt(a),
      onGround: a.onGround,
      db: a.level.db,
    })),
)

const legendSource = computed(() =>
  traffic.state.value === 'loading' || traffic.state.value === 'error'
    ? 'none'
    : (traffic.data.value?.source ?? 'none'),
)

const liveHref = computed(() => router.resolve({ name: 'home' }).href)
const trafficError = computed(() => describeHttpError(traffic.error.value))

const trafficProps = computed(() => {
  const result = traffic.data.value
  return {
    source: result?.source ?? 'live',
    sampleReason: result?.reason ?? null,
    problem: result?.problem,
    snapshotTime: result?.traffic.time ?? null,
    count: fleet.value.length,
    loudest: loudest.value,
    liveHref: result?.reason === 'forced' ? liveHref.value : undefined,
  }
})

// ── Weather ────────────────────────────────────────────────────────────────

const weather = useLoad((signal) => fetchWeather({ signal }), {
  isEmpty: (w) => w.current === null && w.days.length === 0,
})
const weatherError = computed(() => describeHttpError(weather.error.value))

/** Today in Brussels, from the observation when there is one, else from the clock. */
const today = computed(
  () =>
    weather.data.value?.current?.time.slice(0, 10) ??
    new Intl.DateTimeFormat('en-CA', { timeZone: AIRPORT_TIME_ZONE }).format(new Date()),
)
const current = computed(() => weather.data.value?.current ?? null)
const days = computed(() => nextDays(weather.data.value?.days ?? [], today.value))

/** One request, two blocks: each is empty on its own when its part of the answer is missing. */
const blockPanel = (has: () => boolean) =>
  computed(() => {
    const panel = weather.panel.value
    return panel.state === 'ready' || panel.state === 'empty'
      ? { ...panel, state: has() ? ('ready' as const) : ('empty' as const) }
      : panel
  })
const currentPanel = blockPanel(() => current.value !== null)
const forecastPanel = blockPanel(() => days.value.length > 0)

// ── Map ────────────────────────────────────────────────────────────────────

const tilesFailed = ref(false)
const airport = { ...EBBR, name: `${AIRPORT_NAME} (${AIRPORT_ICAO})` }
</script>

<template>
  <CanvasLayout>
    <NoiseMap
      :center="EBBR"
      :zoom="MAP_ZOOM"
      :airport="airport"
      :outlines="REFERENCE_OUTLINES"
      :field="field"
      :aircraft="mapAircraft"
      :theme="theme"
      label="Map of aircraft noise around Brussels Airport"
      @tile-error="tilesFailed = true"
    />

    <template #overlay>
      <div class="home__overlay">
        <p v-if="tilesFailed" class="home__notice" role="status">
          Some map tiles could not load. The noise field and the aircraft still show.
        </p>
        <NoiseLegend class="home__legend" :aircraft-count="fleet.length" :source="legendSource" />
      </div>
    </template>

    <template #panel>
      <div class="home__panel">
        <section class="home__block" aria-labelledby="wind-title">
          <div class="home__block-head">
            <h2 id="wind-title" class="home__title">Wind at {{ AIRPORT_ICAO }} now</h2>
            <UButton
              color="neutral"
              variant="outline"
              size="sm"
              icon="i-lucide-refresh-cw"
              :loading="weather.refreshing.value"
              @click="weather.reload"
            >
              Refresh weather
            </UButton>
          </div>
          <PanelState
            v-bind="currentPanel"
            loading-title="Loading the wind at EBBR…"
            empty-icon="i-lucide-wind"
            empty-title="No current wind in the answer"
            empty-description="Open-Meteo sent no usable observation. Refresh to ask again."
            :error-title="`Weather unavailable: ${weatherError.title}`"
            :error-description="weatherError.description"
            @retry="weather.reload"
          >
            <WindNow
              v-if="current"
              :direction-deg="current.directionDeg"
              :speed-kt="current.speedKt"
              :gust-kt="current.gustKt"
              :weather-code="current.weatherCode"
              :observed-at="current.time"
            />
          </PanelState>
        </section>

        <section class="home__block" aria-labelledby="forecast-title">
          <h2 id="forecast-title" class="home__title">Next {{ FORECAST_DAYS }} days</h2>
          <PanelState
            v-bind="forecastPanel"
            loading-title="Loading the forecast…"
            empty-icon="i-lucide-calendar-x"
            empty-title="No forecast for the coming days"
            empty-description="Open-Meteo sent no days after today. Refresh to ask again."
            :error-title="`Forecast unavailable: ${weatherError.title}`"
            :error-description="weatherError.description"
            @retry="weather.reload"
          >
            <ForecastStrips :days="days" />
          </PanelState>
        </section>

        <section class="home__block" aria-labelledby="traffic-title">
          <h2 id="traffic-title" class="home__title">Aircraft</h2>
          <PanelState
            v-bind="traffic.panel.value"
            loading-title="Asking OpenSky for aircraft…"
            empty-icon="i-lucide-plane"
            :error-title="`Aircraft unavailable: ${trafficError.title}`"
            :error-description="trafficError.description"
            @retry="traffic.reload"
          >
            <TrafficPanel
              v-bind="trafficProps"
              v-model:polling="polling"
              @reload="traffic.reload"
            />
            <template #empty>
              <TrafficPanel
                v-bind="trafficProps"
                v-model:polling="polling"
                @reload="traffic.reload"
              />
            </template>
          </PanelState>
        </section>

        <section class="home__block">
          <NoiseTable />
        </section>

        <p class="home__credits">
          Positions:
          <a href="https://opensky-network.org" target="_blank" rel="noopener">OpenSky Network</a>.
          Weather: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a>.
          Outlines of Brussels and the airport belt are approximate.
        </p>
      </div>
    </template>
  </CanvasLayout>
</template>

<style scoped>
.home__overlay {
  position: absolute;
  inset: auto auto var(--space-6) var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  max-width: calc(100% - var(--space-6));
}
/* Small canvas (a phone): the legend moves to the top right, out of the attribution's way,
   and the zoom control keeps the top left. */
@container (max-width: 768px) {
  .home__overlay {
    inset: var(--space-3) var(--space-3) auto auto;
    align-items: flex-end;
    max-width: 60%;
  }
}
.home__notice {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-warning-text);
  font-size: var(--text-xs);
}
.home__panel {
  display: flex;
  flex-direction: column;
}
.home__block {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.home__block-head {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: space-between;
}
.home__title {
  margin: 0;
  font-size: var(--text-md);
}
.home__credits {
  margin: 0;
  padding: var(--space-4);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.home__credits a {
  color: var(--color-primary-text);
}
</style>
