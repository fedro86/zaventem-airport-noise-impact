<script setup lang="ts">
import { defineAsyncComponent, onMounted } from 'vue'
import { useAircraft } from '../composables/useAircraft'
import { useWeather } from '../composables/useWeather'
import AircraftPanel from '../components/AircraftPanel.vue'
import WindPanel from '../components/WindPanel.vue'
import ForecastPanel from '../components/ForecastPanel.vue'
import NoisePanel from '../components/NoisePanel.vue'

// Leaflet is loaded in its own chunk so the panels render even if the map fails.
const NoiseMap = defineAsyncComponent(() => import('../components/NoiseMap.vue'))

const flights = useAircraft()
const { status: aircraftStatus, source, aircraft, error: aircraftError, updatedAt, busy: aircraftBusy, polling, canPoll, forceSample } = flights
const weather = useWeather()
const { status: weatherStatus, report, error: weatherError, busy: weatherBusy } = weather

onMounted(() => {
  void flights.load()
  void weather.refresh()
})
</script>

<template>
  <div
    class="flex min-h-dvh flex-col lg:block lg:h-dvh lg:overflow-hidden"
    data-testid="dashboard"
  >
    <div class="relative h-[55dvh] min-h-80 shrink-0 lg:absolute lg:inset-0 lg:h-auto">
      <NoiseMap :aircraft="aircraft" />
    </div>

    <aside
      class="relative z-[1000] flex w-full flex-col gap-3 p-3 lg:absolute lg:inset-y-0 lg:right-0 lg:w-[400px] lg:overflow-y-auto"
      aria-label="Dashboard panels"
    >
      <header class="rounded-lg border border-default bg-default/85 px-3 py-2.5 backdrop-blur-sm">
        <h1 class="text-base font-semibold text-highlighted">
          Zaventem aircraft noise
        </h1>
        <p class="text-xs text-muted">
          Relative noise around Brussels Airport (EBBR) from aircraft positions, with wind and a runway hint.
        </p>
      </header>

      <AircraftPanel
        v-model:polling="polling"
        :status="aircraftStatus"
        :source="source"
        :aircraft="aircraft"
        :error="aircraftError"
        :updated-at="updatedAt"
        :busy="aircraftBusy"
        :can-poll="canPoll"
        :force-sample="forceSample"
        @reload="flights.load()"
      />

      <WindPanel
        :status="weatherStatus"
        :current="report?.current ?? null"
        :error="weatherError"
        :warnings="report?.warnings"
        :busy="weatherBusy"
        @refresh="weather.refresh()"
      />

      <ForecastPanel
        :status="weatherStatus"
        :days="report?.days ?? []"
        :error="weatherError"
      />

      <NoisePanel />

      <p class="px-1 pb-2 text-[11px]/4 text-dimmed">
        Runway tags are a wind-only hint (25 kept up to 5 kt tailwind unless another runway has over 2 kt more headwind; calm under 3 kt stays 25).
        They ignore the preferential runway scheme, time of day and ATC decisions.
        Aircraft data: OpenSky Network. Weather: Open-Meteo. Region outlines are approximate.
      </p>
    </aside>
  </div>
</template>
