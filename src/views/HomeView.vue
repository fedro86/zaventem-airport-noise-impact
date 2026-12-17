<script setup lang="ts">
/**
 * VIEW (layer 5) — the dashboard: the noise map fills the page, the panels float over it.
 * Wires OpenSky (traffic, with the bundled sample as fallback, `?sample=1` to force it, polling
 * opt-in) and Open-Meteo (wind now and the next days, on load and on Refresh) into the map and
 * the cards. Each panel shows its own loading, error, empty and ready states; the map never
 * depends on them. Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
import NoiseMap from '@/components/NoiseMap.vue'
import PanelState from '@/patterns/PanelState.vue'
import WindNow from '@/patterns/WindNow.vue'
import ForecastDays from '@/patterns/ForecastDays.vue'
import AircraftList from '@/patterns/AircraftList.vue'
import NoiseLevels from '@/patterns/NoiseLevels.vue'
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import { useLoad } from '@/composables/useLoad'
import {
  AIRPORT,
  AIRPORT_BELT_OUTLINE,
  BRUSSELS_REGION_OUTLINE,
  MAP_ZOOM,
  STUDY_WINDOW,
} from '@/domain/airport'
import { POLL_INTERVAL_S, type Aircraft, type TrafficSource } from '@/domain/aircraft'
import { FIELD_COLS, FIELD_ROWS, trafficField } from '@/domain/noise'
import { SAMPLE_TRAFFIC } from '@/domain/sampleTraffic'
import { FORECAST_DAYS } from '@/domain/weather'
import { describeHttpError, HttpError } from '@/services/http'
import { fetchStates } from '@/services/openSky'
import { fetchWeather } from '@/services/openMeteo'

const route = useRoute()
const forceSample = computed(() => route.query.sample === '1')

interface Traffic {
  source: TrafficSource
  aircraft: Aircraft[]
  /** When the positions were taken (live only), Unix seconds. */
  timeS: number | null
  /** Why the sample is shown instead of live data; null when live or forced. */
  fallback: { title: string; description: string } | null
}

const traffic = useLoad<Traffic>(
  async (signal) => {
    if (forceSample.value)
      return { source: 'sample', aircraft: SAMPLE_TRAFFIC, timeS: null, fallback: null }
    try {
      const answer = await fetchStates(STUDY_WINDOW, { signal })
      return { source: 'live', aircraft: answer.aircraft, timeS: answer.timeS, fallback: null }
    } catch (error) {
      if (error instanceof HttpError && error.kind === 'aborted') throw error
      return {
        source: 'sample',
        aircraft: SAMPLE_TRAFFIC,
        timeS: null,
        fallback: describeHttpError(error),
      }
    }
  },
  { isEmpty: (data) => data.aircraft.length === 0 },
)

const weather = useLoad((signal) => fetchWeather({ signal }), {
  isEmpty: (data) => data.current === null && data.days.length === 0,
})

/** One request feeds two panels: each is empty on its own when its half is missing. */
const windPanel = computed(() => ({
  ...weather.panel.value,
  state:
    weather.state.value === 'ready' && !weather.data.value?.current
      ? ('empty' as const)
      : weather.state.value,
}))
const daysPanel = computed(() => ({
  ...weather.panel.value,
  state:
    weather.state.value === 'ready' && !weather.data.value?.days.length
      ? ('empty' as const)
      : weather.state.value,
}))
const weatherError = computed(() => describeHttpError(weather.error.value))
const trafficError = computed(() => describeHttpError(traffic.error.value))

const aircraft = computed(() => traffic.data.value?.aircraft ?? [])
const field = computed(() => trafficField(aircraft.value, STUDY_WINDOW, FIELD_COLS, FIELD_ROWS))
const source = computed(() => traffic.data.value?.source ?? null)
const outlines = [
  { name: 'Brussels-Capital Region', points: BRUSSELS_REGION_OUTLINE },
  { name: 'Flemish airport belt', points: AIRPORT_BELT_OUTLINE },
]

const status = computed(() => {
  const data = traffic.data.value
  if (traffic.state.value === 'loading')
    return { icon: 'i-lucide-loader', text: 'Loading aircraft…' }
  if (!data) return { icon: 'i-lucide-plane', text: 'No aircraft data' }
  if (data.source === 'sample')
    return {
      icon: 'i-lucide-flask-conical',
      text: data.fallback ? 'OpenSky unreachable: sample traffic' : 'Sample traffic',
    }
  const at = new Date(data.timeS! * 1000).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Brussels',
  })
  return { icon: 'i-lucide-radio', text: `Live: ${data.aircraft.length} aircraft at ${at}` }
})

const polling = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
watch(polling, (on) => {
  clearInterval(timer)
  timer = on ? setInterval(() => void traffic.reload(), POLL_INTERVAL_S * 1000) : undefined
  if (on) void traffic.reload()
})
onBeforeUnmount(() => clearInterval(timer))

const tilesFailed = ref(false)
</script>

<template>
  <CanvasLayout panel="float" class="home">
    <NoiseMap
      :center="AIRPORT.position"
      :zoom="MAP_ZOOM"
      :airport-name="`${AIRPORT.name} (${AIRPORT.icao})`"
      :field="field"
      :aircraft="aircraft"
      :outlines="outlines"
      @tileerror="tilesFailed = true"
    />

    <template #overlay>
      <div class="home__status" role="status">
        <UIcon :name="status.icon" aria-hidden="true" />
        <span>{{ status.text }}</span>
      </div>
      <p v-if="tilesFailed" class="home__notice" role="status">
        Map tiles did not load; the noise field and aircraft are still drawn.
      </p>
      <NoiseLegend class="home__legend home__wide" :source="source" />
      <UPopover :content="{ side: 'top', align: 'start' }">
        <UButton
          class="home__legend-button home__narrow"
          icon="i-lucide-info"
          label="Legend"
          color="neutral"
          variant="outline"
          size="sm"
        />
        <template #content>
          <NoiseLegend class="home__legend-pop" :source="source" />
        </template>
      </UPopover>
    </template>

    <template #panel>
      <UCard>
        <UCollapsible default-open>
          <UButton
            label="Wind now at EBBR"
            color="neutral"
            variant="link"
            block
            trailing-icon="i-lucide-chevron-down"
            class="home__fold"
          />
          <template #content>
            <div class="home__card">
              <PanelState
                v-bind="windPanel"
                loading-title="Loading the wind…"
                empty-icon="i-lucide-wind"
                empty-title="No current wind"
                empty-description="Open-Meteo answered without a current wind. Refresh in a moment."
                :error-title="weatherError.title"
                :error-description="weatherError.description"
                @retry="weather.reload"
              >
                <WindNow v-if="weather.data.value?.current" :wind="weather.data.value.current" />
              </PanelState>
              <UButton
                class="home__refresh"
                icon="i-lucide-refresh-cw"
                label="Refresh weather"
                color="neutral"
                variant="outline"
                size="sm"
                :loading="weather.refreshing.value"
                @click="weather.reload"
              />
            </div>
          </template>
        </UCollapsible>
      </UCard>

      <UCard>
        <UCollapsible default-open>
          <UButton
            :label="`Next ${FORECAST_DAYS} days`"
            color="neutral"
            variant="link"
            block
            trailing-icon="i-lucide-chevron-down"
            class="home__fold"
          />
          <template #content>
            <div class="home__card">
              <PanelState
                v-bind="daysPanel"
                loading-title="Loading the forecast…"
                empty-icon="i-lucide-calendar-x"
                empty-title="No forecast days"
                empty-description="Open-Meteo answered without the coming days. Refresh in a moment."
                :error-title="weatherError.title"
                :error-description="weatherError.description"
                @retry="weather.reload"
              >
                <ForecastDays v-if="weather.data.value" :days="weather.data.value.days" />
              </PanelState>
            </div>
          </template>
        </UCollapsible>
      </UCard>

      <UCard>
        <UCollapsible>
          <UButton
            :label="`Aircraft${aircraft.length ? ` (${aircraft.length})` : ''}`"
            color="neutral"
            variant="link"
            block
            trailing-icon="i-lucide-chevron-down"
            class="home__fold"
          />
          <template #content>
            <div class="home__card">
              <UAlert
                v-if="traffic.data.value?.fallback"
                color="warning"
                variant="subtle"
                icon="i-lucide-cloud-off"
                :title="`OpenSky unreachable: ${traffic.data.value.fallback.title.toLowerCase()}`"
                description="Showing the bundled sample traffic instead."
              />
              <p v-else-if="source === 'sample'" class="home__muted">
                Sample traffic (forced by the address). Remove <code>?sample=1</code> to ask
                OpenSky.
              </p>
              <USwitch
                v-model="polling"
                :disabled="forceSample"
                :label="`Update from OpenSky every ${POLL_INTERVAL_S} s`"
              />
              <PanelState
                v-bind="traffic.panel.value"
                loading-title="Asking OpenSky…"
                empty-icon="i-lucide-plane"
                empty-title="No aircraft in the window"
                empty-description="OpenSky sees nothing around Brussels right now."
                :error-title="trafficError.title"
                :error-description="trafficError.description"
                @retry="traffic.reload"
              >
                <div class="home__scroll">
                  <AircraftList :aircraft="aircraft" />
                </div>
              </PanelState>
              <p class="home__muted">* placeholder level, not a measurement.</p>
            </div>
          </template>
        </UCollapsible>
      </UCard>

      <UCard>
        <UCollapsible>
          <UButton
            label="Noise levels table"
            color="neutral"
            variant="link"
            block
            trailing-icon="i-lucide-chevron-down"
            class="home__fold"
          />
          <template #content>
            <div class="home__card home__scroll">
              <NoiseLevels />
            </div>
          </template>
        </UCollapsible>
      </UCard>
    </template>
  </CanvasLayout>
</template>

<style scoped>
.home__fold {
  justify-content: space-between;
  padding: 0;
  font-weight: var(--weight-medium);
}
.home__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-top: var(--space-3);
}
.home__refresh {
  align-self: flex-start;
}
.home__scroll {
  max-height: calc(var(--size-canvas-mobile) * 0.6);
  overflow-y: auto;
}
.home__muted {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.home__status {
  position: absolute;
  top: var(--space-3);
  left: calc(var(--space-12) + var(--space-3));
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  max-width: calc(100% - var(--space-12) * 2);
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  font-size: var(--text-xs);
}
.home__notice {
  position: absolute;
  top: calc(var(--space-12) + var(--space-2));
  left: calc(var(--space-12) + var(--space-3));
  margin: 0;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-warning-text);
  font-size: var(--text-xs);
}
.home__legend {
  position: absolute;
  bottom: var(--space-6);
  left: var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}
.home__legend-pop {
  padding: var(--space-3);
}
.home__legend-button {
  position: absolute;
  bottom: var(--space-6);
  left: var(--space-3);
  background: var(--color-surface);
}

/* --bp-md, CanvasLayout's own breakpoint: the full legend from there, the button below it. */
@container (max-width: 768px) {
  .home__wide {
    display: none;
  }
}
@container (min-width: 769px) {
  .home__narrow {
    display: none;
  }
}
</style>
