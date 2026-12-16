<script setup lang="ts">
/**
 * VIEW (layer 5) — the noise dashboard: the map with the relative noise field, and a side panel
 * with the wind at EBBR, the runway hint, the next three days, the traffic source and the
 * placeholder levels.
 *
 * Wiring:
 * - weather: Open-Meteo, loaded with the page and on Refresh (useLoad);
 * - traffic: OpenSky `states/all`, once at start, on Refresh and every 30 s when polling is
 *   switched on. Any OpenSky failure falls back to the bundled sample, said in the panel;
 *   `?sample=1` (before or after the `#`) forces the sample;
 * - both go through the same domain path: aircraft → noiseSources → the map's field.
 * Each panel shows its own loading, error, empty and ready states (PanelState); a failure in
 * one never reaches the map or the other panels.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
import NoiseMap, { type MapAircraft } from '@/components/NoiseMap.vue'
import PanelState from '@/patterns/PanelState.vue'
import WindNow, { type WindNowData } from '@/patterns/WindNow.vue'
import ForecastDays, { type ForecastDayRow } from '@/patterns/ForecastDays.vue'
import TrafficStatus, { type SampleReason, type TrafficSource } from '@/patterns/TrafficStatus.vue'
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import NoiseTable from '@/patterns/NoiseTable.vue'
import { useLoad } from '@/composables/useLoad'
import type { Aircraft } from '@/domain/aircraft'
import { AIRPORT, MAP_CENTER, MAP_ZOOM, REFERENCE_AREAS } from '@/domain/geography'
import { mergeTrails, noiseSources } from '@/domain/noiseField'
import { CATEGORY_LEVELS, DEFAULT_DB, TYPE_LEVELS, placeholderLevel } from '@/domain/noiseLevels'
import { skyFromCode } from '@/domain/weather'
import { runwayHint } from '@/domain/windRunway'
import { HttpError, describeHttpError } from '@/services/http'
import { fetchWeather, isEmptyWeather } from '@/services/openMeteo'
import { fetchStates } from '@/services/opensky'
import { sampleTraffic } from '@/services/sampleTraffic'

const POLL_SECONDS = 30

const route = useRoute()
/** `?sample=1` in the page's query (`/?sample=1#/`) or the route's (`#/?sample=1`). */
const forceSample =
  new URLSearchParams(window.location.search).get('sample') === '1' || route.query.sample === '1'

// ── Weather ────────────────────────────────────────────────────────────────────────────────

const weather = useLoad((signal) => fetchWeather({ signal }), { isEmpty: isEmptyWeather })

const windState = computed(() =>
  weather.state.value === 'ready' && !weather.data.value?.current ? 'empty' : weather.state.value,
)
const forecastState = computed(() =>
  weather.state.value === 'ready' && !weather.data.value?.days.length
    ? 'empty'
    : weather.state.value,
)
const weatherError = computed(() => describeHttpError(weather.error.value))

const wind = computed<WindNowData | null>(() => {
  const current = weather.data.value?.current
  if (!current) return null
  return { ...current, sky: skyFromCode(current.weatherCode) }
})
const hint = computed(() =>
  wind.value ? runwayHint(wind.value.directionDeg, wind.value.speedKt) : null,
)
const days = computed<ForecastDayRow[]>(() =>
  (weather.data.value?.days ?? []).map((day) => ({
    date: day.date,
    directionDeg: day.directionDeg,
    speedKt: day.speedKt,
    gustKt: day.gustKt,
    sky: skyFromCode(day.weatherCode),
    precipitationMm: day.precipitationMm,
    runwayTag:
      day.directionDeg === null || day.speedKt === null
        ? null
        : runwayHint(day.directionDeg, day.speedKt).runway.tag,
  })),
)

// ── Traffic ────────────────────────────────────────────────────────────────────────────────

interface Traffic {
  source: TrafficSource
  sampleReason: SampleReason | null
  failure: string | null
  aircraft: Aircraft[]
  /** Unix seconds of the live snapshot. */
  time: number | null
}

/** The last live aircraft, to record their tracks across polls. */
let lastLive: Aircraft[] = []

async function loadTraffic(signal: AbortSignal): Promise<Traffic> {
  if (forceSample)
    return {
      source: 'sample',
      sampleReason: 'forced',
      failure: null,
      aircraft: sampleTraffic(),
      time: null,
    }
  try {
    const snapshot = await fetchStates({ signal })
    lastLive = mergeTrails(lastLive, snapshot.aircraft)
    return {
      source: 'live',
      sampleReason: null,
      failure: null,
      aircraft: lastLive,
      time: snapshot.time,
    }
  } catch (error) {
    if (error instanceof HttpError && error.kind === 'aborted') throw error
    const { title, description } = describeHttpError(error)
    return {
      source: 'sample',
      sampleReason: 'unreachable',
      failure: `${title}. ${description}`,
      aircraft: sampleTraffic(),
      time: null,
    }
  }
}

const traffic = useLoad(loadTraffic, { isEmpty: (t) => t.aircraft.length === 0 })

/** Keep the previous answer on screen while a refresh runs. */
const trafficState = computed(() =>
  traffic.state.value === 'loading' && traffic.data.value
    ? traffic.data.value.aircraft.length
      ? 'ready'
      : 'empty'
    : traffic.state.value,
)
const trafficRefreshing = computed(
  () => traffic.state.value === 'loading' && traffic.data.value !== undefined,
)
const aircraft = computed(() => traffic.data.value?.aircraft ?? [])
const sources = computed(() => noiseSources(aircraft.value))

const clock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'Europe/Brussels',
})
const takenAt = computed(() => {
  const time = traffic.data.value?.time
  return time ? clock.format(new Date(time * 1000)) : null
})

const altitudeText = (plane: Aircraft) =>
  plane.onGround
    ? 'on the ground'
    : plane.altitudeM === null
      ? 'altitude unknown'
      : `${Math.round(plane.altitudeM * 3.28084).toLocaleString('en-GB')} ft`
const mapAircraft = computed<MapAircraft[]>(() =>
  aircraft.value.map((plane) => {
    const level = placeholderLevel(plane)
    const name = plane.callsign ?? plane.id.toUpperCase()
    const type = plane.typeCode ? ` ${plane.typeCode}` : ''
    return {
      id: plane.id,
      lat: plane.lat,
      lon: plane.lon,
      headingDeg: plane.headingDeg,
      onGround: plane.onGround,
      label: `${name}${type}, ${altitudeText(plane)}, ~${level.db} dB(A) placeholder`,
    }
  }),
)
const seenKeys = computed(() => [
  ...new Set(
    aircraft.value.flatMap((plane) => [
      ...(plane.typeCode ? [plane.typeCode] : []),
      ...(plane.category === null ? [] : [String(plane.category)]),
    ]),
  ),
])

// ── Polling and refresh ────────────────────────────────────────────────────────────────────

const polling = ref(false)
const timer = shallowRef<ReturnType<typeof setInterval>>()

watch(polling, (on) => {
  clearInterval(timer.value)
  timer.value = on ? setInterval(() => void traffic.reload(), POLL_SECONDS * 1000) : undefined
})
onBeforeUnmount(() => clearInterval(timer.value))

function refresh() {
  void weather.reload()
  void traffic.reload()
}
</script>

<template>
  <CanvasLayout>
    <NoiseMap
      :center="MAP_CENTER"
      :zoom="MAP_ZOOM"
      :airport="AIRPORT"
      :areas="REFERENCE_AREAS"
      :sources="sources"
      :aircraft="mapAircraft"
    />

    <template #overlay>
      <div class="home__legend">
        <NoiseLegend />
      </div>
    </template>

    <template #panel>
      <div class="home__panel">
        <header class="home__intro">
          <h1 class="home__title">Aircraft noise around Brussels Airport</h1>
          <p class="home__lead">
            Where aircraft are loudest right now, from their positions, a short stretch of their
            track and their altitude, with the wind that sets the runway.
          </p>
          <UButton
            icon="i-lucide-refresh-cw"
            color="neutral"
            variant="outline"
            :loading="weather.state.value === 'loading' || trafficRefreshing"
            @click="refresh"
          >
            Refresh wind and aircraft
          </UButton>
        </header>

        <section class="home__section" aria-labelledby="home-wind">
          <h2 id="home-wind" class="home__heading">Wind at EBBR now</h2>
          <PanelState
            :state="windState"
            loading-title="Loading the wind at EBBR"
            empty-icon="i-lucide-wind"
            empty-title="No current wind in the answer"
            empty-description="Open-Meteo answered without a current observation. Refresh in a few minutes."
            :error-title="`Wind unavailable: ${weatherError.title.toLowerCase()}`"
            :error-description="weatherError.description"
            @retry="weather.reload"
          >
            <WindNow v-if="wind && hint" :wind="wind" :hint="hint" />
          </PanelState>
        </section>

        <section class="home__section" aria-labelledby="home-forecast">
          <h2 id="home-forecast" class="home__heading">Next three days</h2>
          <PanelState
            :state="forecastState"
            loading-title="Loading the forecast"
            empty-icon="i-lucide-calendar-x"
            empty-title="No forecast days in the answer"
            empty-description="Open-Meteo sent no days after today. Refresh later."
            :error-title="`Forecast unavailable: ${weatherError.title.toLowerCase()}`"
            :error-description="weatherError.description"
            @retry="weather.reload"
          >
            <ForecastDays :days="days" />
          </PanelState>
          <p class="home__fineprint">
            Runway tags come from the wind alone, like the hint above: no schedule, night regime or
            visibility.
          </p>
        </section>

        <section class="home__section" aria-labelledby="home-traffic">
          <h2 id="home-traffic" class="home__heading">Aircraft</h2>
          <PanelState
            :state="trafficState"
            loading-title="Asking OpenSky for aircraft"
            empty-icon="i-lucide-plane"
            error-title="Aircraft unavailable"
            @retry="traffic.reload"
          >
            <TrafficStatus
              v-if="traffic.data.value"
              v-model:polling="polling"
              :source="traffic.data.value.source"
              :sample-reason="traffic.data.value.sampleReason"
              :failure="traffic.data.value.failure"
              :count="aircraft.length"
              :taken-at="takenAt"
              :poll-seconds="POLL_SECONDS"
              :refreshing="trafficRefreshing"
            />
            <template #empty>
              <div class="home__empty">
                <p>No aircraft in the study window right now. The map stays quiet.</p>
                <TrafficStatus
                  v-if="traffic.data.value"
                  v-model:polling="polling"
                  :source="traffic.data.value.source"
                  :sample-reason="traffic.data.value.sampleReason"
                  :failure="traffic.data.value.failure"
                  :count="0"
                  :taken-at="takenAt"
                  :poll-seconds="POLL_SECONDS"
                  :refreshing="trafficRefreshing"
                />
              </div>
            </template>
          </PanelState>
        </section>

        <section class="home__section" aria-labelledby="home-levels">
          <h2 id="home-levels" class="home__heading">Placeholder levels</h2>
          <NoiseTable
            :categories="CATEGORY_LEVELS"
            :types="TYPE_LEVELS"
            :seen="seenKeys"
            :default-db="DEFAULT_DB"
          />
        </section>

        <footer class="home__fineprint">
          Aircraft: OpenSky Network. Weather: Open-Meteo. Reference edges are approximate. This is a
          relative picture for one moment, not a regulatory noise contour.
        </footer>
      </div>
    </template>
  </CanvasLayout>
</template>

<style scoped>
.home__legend {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
  right: var(--space-12);
  display: flex;
}
.home__panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--space-4);
}
.home__intro {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}
.home__title {
  font-size: var(--text-xl);
  line-height: var(--leading-tight);
}
.home__lead {
  color: var(--color-text-muted);
}
.home__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.home__heading {
  padding-bottom: var(--space-1);
  border-bottom: 1px solid var(--color-border);
  font-family: var(--font-heading);
  font-size: var(--text-md);
  font-weight: var(--weight-heading);
}
.home__empty {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.home__fineprint {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
