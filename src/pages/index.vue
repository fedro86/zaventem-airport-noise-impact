<script setup lang="ts">
import { ref } from 'vue'
import NoiseMap from '../components/NoiseMap.vue'
import WeatherPanel from '../components/WeatherPanel.vue'
import AircraftPanel from '../components/AircraftPanel.vue'
import NoiseTablePanel from '../components/NoiseTablePanel.vue'
import { useDashboardState } from '../composables/useDashboardState'
import { NOISE_FIELD_DISCLAIMER } from '../domain/noiseKernel'

const {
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
  weatherStatus,
  weatherData,
  weatherError,
  isWeatherRefreshing,
  activeRunwayGroup,
  refreshWeather,
  togglePolling,
  switchAircraftSource,
  handleAircraftRefreshClick
} = useDashboardState()

const sidebarOpen = ref(true)
</script>

<template>
  <div
    class="flex flex-col min-h-dvh lg:h-dvh w-full bg-default text-highlighted overflow-x-hidden"
    data-testid="dashboard-scaffold"
  >
    <!-- Compact dark top bar -->
    <header class="shrink-0 z-20 border-b border-default bg-default/95 backdrop-blur-md px-3 sm:px-4 py-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="flex items-center justify-center w-8 h-8 rounded-lg bg-error/15 border border-error/40 text-error font-mono text-xs font-bold shrink-0">
            EBBR
          </div>
          <div class="min-w-0">
            <h1 class="text-sm sm:text-base font-semibold tracking-tight text-highlighted truncate">
              Zaventem Aircraft Noise
            </h1>
            <p class="text-[11px] text-muted truncate">
              Brussels Airport · Relative KDE field &amp; wind runway hint
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <span
            v-if="weatherData?.current"
            class="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-elevated border border-default text-toned"
          >
            <span>{{ weatherData.current.runwayHint.tag }}</span>
            <span class="text-dimmed">·</span>
            <span>
              {{ weatherData.current.speedKt != null ? `${Math.round(weatherData.current.speedKt)} kt` : '—' }}
              {{ weatherData.current.cardinal }}
            </span>
          </span>

          <button
            type="button"
            class="hidden lg:inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-elevated border border-default text-toned hover:text-highlighted hover:border-accented transition-colors cursor-pointer"
            :aria-expanded="sidebarOpen"
            @click="sidebarOpen = !sidebarOpen"
          >
            {{ sidebarOpen ? 'Hide Panels' : 'Show Panels' }}
          </button>
        </div>
      </div>
    </header>

    <!-- Map-first main layout: side-by-side on desktop, map-on-top stacked cleanly on 390px phone -->
    <main class="flex-1 flex flex-col lg:flex-row min-h-0 w-full">
      <!-- Primary map canvas -->
      <div class="relative w-full h-[54vh] min-h-[360px] lg:h-full lg:flex-1 min-w-0">
        <NoiseMap
          :aircraft="aircraft"
          :active-runway-group="activeRunwayGroup"
          :selected-icao24="selectedIcao24"
          :data-source-label="dataSourceLabel"
          @select-aircraft="selectedIcao24 = $event"
        />
      </div>

      <!-- Telemetry & forecast sidebar -->
      <aside
        v-show="sidebarOpen"
        class="w-full lg:w-[400px] xl:w-[420px] shrink-0 border-t lg:border-t-0 lg:border-l border-default bg-default lg:overflow-y-auto"
        aria-label="Dashboard panels"
      >
        <div class="p-3 sm:p-3.5 space-y-3.5">
          <WeatherPanel
            :status="weatherStatus"
            :data="weatherData"
            :error-message="weatherError"
            :is-refreshing="isWeatherRefreshing"
            @refresh="refreshWeather"
          />

          <AircraftPanel
            :status="aircraftStatus"
            :source="aircraftSource"
            :forced-sample="forcedSample"
            :fallback-active="fallbackActive"
            :polling-enabled="pollingEnabled"
            :is-refreshing="isAircraftRefreshing"
            :error-message="aircraftError"
            :last-updated-label="aircraftLastUpdated"
            :aircraft="aircraft"
            :selected-icao24="selectedIcao24"
            @refresh="handleAircraftRefreshClick"
            @toggle-polling="togglePolling"
            @switch-source="switchAircraftSource"
            @select-aircraft="selectedIcao24 = $event"
          />

          <NoiseTablePanel />

          <footer class="rounded-lg border border-muted bg-muted/60 px-3 py-2 text-[10px] leading-relaxed text-dimmed">
            {{ NOISE_FIELD_DISCLAIMER }} Data sources: OpenSky Network (ADS-B states), Open-Meteo (EBBR wind), Esri Dark Gray Canvas.
          </footer>
        </div>
      </aside>
    </main>
  </div>
</template>
