<script setup lang="ts">
import { computed } from 'vue'
import PanelShell, { type PanelStatus } from './PanelShell.vue'
import RunwayTag from './RunwayTag.vue'
import { dayLabel, kt, windText } from '../lib/format'
import { skySymbol, type DayForecast } from '../lib/weather'
import type { LoadStatus } from '../composables/useWeather'

const props = defineProps<{
  status: LoadStatus
  error: string | null
  days: DayForecast[]
}>()

defineEmits<{ refresh: [] }>()

const panelStatus = computed<PanelStatus>(() => {
  if (props.status === 'idle' || (props.status === 'loading' && !props.days.length)) return 'loading'
  if (props.status === 'error') return 'error'
  return props.days.length ? 'ready' : 'empty'
})

function precip(day: DayForecast): string {
  if (day.precipitationMm === null) return '—'
  const mm = `${day.precipitationMm.toFixed(1)} mm`
  return day.precipitationProbability === null ? mm : `${mm} · ${Math.round(day.precipitationProbability)}%`
}
</script>

<template>
  <PanelShell
    title="Next three days"
    :status="panelStatus"
    :error="error"
    retry-label="Try again"
    empty-text="No forecast days after today in the response."
    @retry="$emit('refresh')"
  >
    <ul
      class="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1"
      data-testid="forecast-ready"
    >
      <li
        v-for="day in days"
        :key="day.date"
        class="rounded-md bg-default/60 p-2 text-sm"
        data-testid="forecast-day"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-medium">{{ dayLabel(day.date) }}</span>
          <RunwayTag :hint="day.hint" />
        </div>
        <div class="mt-1 flex items-center gap-2">
          <span
            class="text-lg leading-none"
            aria-hidden="true"
          >{{ skySymbol(day.weatherCode) }}</span>
          <span class="text-muted">{{ day.sky ?? 'Sky —' }}</span>
        </div>
        <dl class="mt-1 grid grid-cols-[auto_1fr] gap-x-2 text-xs">
          <dt class="text-dimmed">
            Wind
          </dt>
          <dd class="font-mono">
            {{ windText(day.directionFrom, day.speedKt) }}
          </dd>
          <dt class="text-dimmed">
            Gust
          </dt>
          <dd class="font-mono">
            {{ kt(day.gustKt) }}
          </dd>
          <dt class="text-dimmed">
            Precip.
          </dt>
          <dd class="font-mono">
            {{ precip(day) }}
          </dd>
        </dl>
      </li>
    </ul>
    <p class="mt-2 text-xs text-dimmed">
      Dominant wind direction and maximum sustained wind per local day. Runway tags use the same wind-only rule.
    </p>
  </PanelShell>
</template>
