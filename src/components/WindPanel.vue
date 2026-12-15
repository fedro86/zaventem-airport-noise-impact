<script setup lang="ts">
import type { WeatherStatus } from '../composables/useWeather'
import type { CurrentWind } from '../lib/weather'
import { compassPoint, skyIcon } from '../lib/weather'
import { formatDegrees, formatKnots, formatLocalIsoTime } from '../lib/format'
import PanelCard from './PanelCard.vue'
import PanelState from './PanelState.vue'
import WindCompass from './WindCompass.vue'
import RunwayTag from './RunwayTag.vue'

const props = defineProps<{
  status: WeatherStatus
  current: CurrentWind | null
  error: string | null
  warnings?: string[]
  busy?: boolean
}>()

const emit = defineEmits<{ refresh: [] }>()

function panelState() {
  if (props.status === 'ready' && !props.current) return 'empty'
  return props.status
}
</script>

<template>
  <PanelCard
    title="Wind now · EBBR"
    icon="i-lucide-wind"
    :state="panelState()"
  >
    <template #actions>
      <UButton
        icon="i-lucide-refresh-cw"
        size="xs"
        color="neutral"
        variant="ghost"
        label="Refresh"
        :loading="busy"
        data-testid="weather-refresh"
        @click="emit('refresh')"
      />
    </template>

    <PanelState
      v-if="status === 'loading'"
      kind="loading"
      message="Loading current wind…"
      :lines="3"
    />
    <PanelState
      v-else-if="status === 'error'"
      kind="error"
      :message="`Weather unavailable: ${error ?? 'unknown error'}`"
    />
    <PanelState
      v-else-if="status === 'empty' || !current"
      kind="empty"
      message="No current wind observation in the forecast."
    />
    <div
      v-else
      class="flex items-center gap-3"
      data-testid="wind-ready"
    >
      <WindCompass :direction-deg="current.directionDeg" />
      <div class="min-w-0 flex-1 space-y-1">
        <p class="text-2xl/7 font-semibold text-highlighted tabular-nums">
          {{ formatKnots(current.speedKt) }}
          <span class="text-sm font-normal text-muted">
            from {{ compassPoint(current.directionDeg) }} {{ formatDegrees(current.directionDeg) }}
          </span>
        </p>
        <p class="text-sm text-muted tabular-nums">
          Gust {{ formatKnots(current.gustKt) }}
        </p>
        <p class="flex items-center gap-1.5 text-sm text-muted">
          <UIcon
            :name="skyIcon(current.weatherCode, current.isDay)"
            class="size-4"
          />
          {{ current.sky }} · observed {{ formatLocalIsoTime(current.time) }}
        </p>
      </div>
    </div>
    <RunwayTag
      v-if="status === 'ready' && current"
      class="mt-2"
      :hint="current.runway"
      detailed
    />
    <PanelState
      v-if="status === 'ready' && warnings && warnings.length"
      class="mt-2"
      kind="warning"
      :message="warnings.join(' ')"
    />
  </PanelCard>
</template>
