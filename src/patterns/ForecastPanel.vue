<script setup lang="ts">
/**
 * PATTERN (layer 3) — the next three local days (today excluded): dominant wind, gust, sky,
 * precipitation and the wind-only runway tag. Props + emit only.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import PanelFrame, { type PanelStatus } from '@/components/PanelFrame.vue'
import WindCompass from '@/components/WindCompass.vue'
import { compassPoint, type DayForecast } from '@/domain/weather'
import type { RunwayId } from '@/domain/runway'

withDefaults(
  defineProps<{
    status: PanelStatus
    days: DayForecast[]
    errorMessage?: string
  }>(),
  { errorMessage: undefined },
)

const emit = defineEmits<{ retry: [] }>()

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
/** "2026-12-17" → "Thu 17". Computed from the date itself: no time zone involved. */
function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  if (!y || !m || !d) return date
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d}`
}

const kt = (value: number | null) => (value === null ? '—' : `${Math.round(value)}`)
const mm = (value: number | null) => (value === null ? '—' : `${value.toFixed(1)} mm`)

const RUNWAY_COLORS: Record<RunwayId, 'secondary' | 'primary' | 'neutral'> = {
  '25': 'secondary',
  '07': 'primary',
  '01': 'neutral',
  '19': 'neutral',
}
</script>

<template>
  <PanelFrame
    title="Next three days"
    icon="i-lucide-calendar-days"
    :status="status"
    :error-message="errorMessage"
    empty-message="No forecast days in the answer."
    retry-label="Retry"
    @retry="emit('retry')"
  >
    <ul class="days">
      <li v-for="day in days" :key="day.date" class="day">
        <span class="day__name">{{ dayLabel(day.date) }}</span>
        <WindCompass
          :direction-deg="day.dominantDirectionDeg"
          size="sm"
          :label="`Dominant wind ${compassPoint(day.dominantDirectionDeg)}`"
        />
        <span class="day__wind">
          <strong>{{ compassPoint(day.dominantDirectionDeg) }} {{ kt(day.maxSpeedKt) }}</strong>
          <small>gust {{ kt(day.maxGustKt) }} kt</small>
        </span>
        <span class="day__sky">
          <UIcon v-if="day.sky" :name="day.sky.icon" :aria-label="day.sky.label" />
          <small>{{ mm(day.precipitationMm) }}</small>
        </span>
        <UBadge
          v-if="day.runway"
          :color="RUNWAY_COLORS[day.runway.runway]"
          variant="soft"
          :title="day.runway.reason"
        >
          {{ day.runway.runway }}
        </UBadge>
        <UBadge v-else color="neutral" variant="outline" title="No wind data">?</UBadge>
      </li>
    </ul>
    <template #footer
      >Max sustained wind and gust (kt), daily rain. Runway tag from the wind alone.</template
    >
  </PanelFrame>
</template>

<style scoped>
.days {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}
.day {
  display: grid;
  grid-template-columns: 3.5rem auto 1fr auto auto;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--color-border);
  font-size: var(--text-sm);
}
.day:last-child {
  border-bottom: 0;
}
.day__name {
  font-weight: var(--weight-medium);
}
.day__wind,
.day__sky {
  display: flex;
  flex-direction: column;
  line-height: var(--leading-tight);
  font-variant-numeric: tabular-nums;
}
.day__sky {
  align-items: center;
}
.day small {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
