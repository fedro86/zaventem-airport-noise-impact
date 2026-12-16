<script setup lang="ts">
import { onMounted } from 'vue'
import NoiseMap from './NoiseMap.vue'
import AircraftPanel from './AircraftPanel.vue'
import WindPanel from './WindPanel.vue'
import ForecastPanel from './ForecastPanel.vue'
import NoisePanel from './NoisePanel.vue'
import { useAircraft } from '../composables/useAircraft'
import { useWeather } from '../composables/useWeather'

const props = defineProps<{ forceSample: boolean }>()

const traffic = useAircraft({ forceSample: props.forceSample })
const weather = useWeather()
const { aircraft, status, source, notice, updatedAt, polling, busy } = traffic

onMounted(() => {
  traffic.start()
  void weather.refresh()
})
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-default text-default lg:h-dvh lg:flex-row">
    <main
      class="relative h-[56svh] shrink-0 lg:order-2 lg:h-auto lg:flex-1"
      data-testid="map-area"
    >
      <NoiseMap :aircraft="aircraft" />
      <div class="pointer-events-none absolute top-2 right-2 z-[900] max-w-[13rem] sm:max-w-[16rem] rounded-md bg-default/80 px-2 py-1 text-[11px] text-muted backdrop-blur">
        Relative noise field from aircraft positions. Not a regulatory contour; levels are placeholders.
      </div>
    </main>

    <aside class="flex w-full flex-col gap-3 border-default p-3 lg:order-1 lg:w-[400px] lg:shrink-0 lg:overflow-y-auto lg:border-r">
      <header>
        <h1 class="text-lg font-semibold tracking-tight text-highlighted">
          Zaventem aircraft noise
        </h1>
        <p class="text-xs text-muted">
          Brussels Airport (EBBR). Aircraft from the OpenSky Network, wind from Open-Meteo.
        </p>
      </header>

      <AircraftPanel
        :status="status"
        :source="source"
        :aircraft="aircraft"
        :notice="notice"
        :updated-at="updatedAt"
        :polling="polling"
        :busy="busy"
        :forced="traffic.forced"
        @update:polling="traffic.setPolling"
        @retry="traffic.loadLive"
        @sample="traffic.switchToSample"
      />

      <WindPanel
        :status="weather.status.value"
        :error="weather.error.value"
        :current="weather.data.value?.current ?? null"
        @refresh="weather.refresh"
      />

      <ForecastPanel
        :status="weather.status.value"
        :error="weather.error.value"
        :days="weather.data.value?.days ?? []"
        @refresh="weather.refresh"
      />

      <p
        v-if="weather.data.value?.issues.length"
        class="px-1 text-xs text-dimmed"
        data-testid="weather-issues"
      >
        Weather data incomplete: {{ weather.data.value.issues.join('; ') }}.
      </p>

      <NoisePanel />

      <footer class="px-1 pb-2 text-[11px] text-dimmed">
        Runway hints use wind only (25 kept up to 5 kt tailwind unless another runway gains more than 2 kt headwind;
        calm under 3 kt stays on 25). They do not reflect the official runway scheme or the runway in use.
        Add <code>?sample=1</code> to the address to force the bundled sample.
      </footer>
    </aside>
  </div>
</template>
