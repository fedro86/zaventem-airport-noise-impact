<script setup lang="ts">
import type { WeatherStatus } from '../composables/useWeather'
import type { DayForecast } from '../lib/weather'
import { compassPoint, skyIcon } from '../lib/weather'
import { formatDay, formatKnots } from '../lib/format'
import PanelCard from './PanelCard.vue'
import PanelState from './PanelState.vue'
import RunwayTag from './RunwayTag.vue'

defineProps<{
  status: WeatherStatus
  days: DayForecast[]
  error: string | null
}>()
</script>

<template>
  <PanelCard
    title="Next 3 days"
    icon="i-lucide-calendar-days"
    :state="status === 'ready' && days.length === 0 ? 'empty' : status"
  >
    <PanelState
      v-if="status === 'loading'"
      kind="loading"
      message="Loading forecast…"
      :lines="3"
    />
    <PanelState
      v-else-if="status === 'error'"
      kind="error"
      :message="`Forecast unavailable: ${error ?? 'unknown error'}`"
    />
    <PanelState
      v-else-if="days.length === 0"
      kind="empty"
      message="No forecast days after today were returned."
    />
    <ul
      v-else
      class="divide-y divide-default"
      data-testid="forecast-ready"
    >
      <li
        v-for="day in days"
        :key="day.date"
        class="flex items-center gap-3 py-2 first:pt-0 last:pb-0"
        data-testid="forecast-day"
      >
        <div class="w-20 shrink-0">
          <p class="text-sm font-medium text-highlighted">
            {{ formatDay(day.date) }}
          </p>
          <p class="flex items-center gap-1 text-xs text-muted">
            <UIcon
              :name="skyIcon(day.weatherCode)"
              class="size-3.5"
            />
            {{ day.sky }}
          </p>
        </div>
        <div class="min-w-0 flex-1 text-xs text-muted tabular-nums">
          <p>
            <span class="text-sm text-highlighted">{{ formatKnots(day.speedKt) }}</span>
            {{ compassPoint(day.directionDeg) }} · gust {{ formatKnots(day.gustKt) }}
          </p>
          <p>
            <template v-if="day.precipitationMm !== null">
              {{ day.precipitationMm.toFixed(1) }} mm
            </template>
            <template v-else>
              — mm
            </template>
            <template v-if="day.precipitationProbability !== null">
              · {{ Math.round(day.precipitationProbability) }}%
            </template>
          </p>
        </div>
        <RunwayTag :hint="day.runway" />
      </li>
    </ul>
  </PanelCard>
</template>
