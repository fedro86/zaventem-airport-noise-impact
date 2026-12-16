<script setup lang="ts">
/**
 * PATTERN (layer 3) — the next local days as a ledger, one row per day: dominant wind (a small
 * compass), strongest wind and gust, sky, precipitation and the runway tag the wind points to.
 * Props only. Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import WindCompass from '@/components/WindCompass.vue'
import type { Sky } from '@/domain/weather'
import { compassPoint } from '@/domain/weather'

export interface ForecastDayRow {
  /** Local date, `YYYY-MM-DD`. */
  date: string
  directionDeg: number | null
  speedKt: number | null
  gustKt: number | null
  sky: Sky
  precipitationMm: number | null
  /** Runway tag (25, 07, 01/19); null when the wind is not known. */
  runwayTag: string | null
}

defineProps<{ days: ForecastDayRow[] }>()

const dayName = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
const formatDate = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return dayName.format(new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1)))
}
const kt = (value: number | null) => (value === null ? '–' : `${Math.round(value)}`)
const wind = (day: ForecastDayRow) =>
  day.directionDeg === null
    ? 'Wind not reported'
    : `${compassPoint(day.directionDeg)} ${kt(day.speedKt)} kt`
const rain = (mm: number | null) => (mm === null ? '–' : `${mm.toFixed(1)} mm`)
</script>

<template>
  <ol class="forecast-days">
    <li v-for="day in days" :key="day.date" class="forecast-days__day">
      <span class="forecast-days__date">{{ formatDate(day.date) }}</span>
      <WindCompass
        class="forecast-days__compass"
        size="sm"
        :direction-deg="day.directionDeg"
        :label="
          day.directionDeg === null
            ? 'Wind direction not reported'
            : `Wind from ${compassPoint(day.directionDeg)}`
        "
      />
      <span class="forecast-days__wind">
        {{ wind(day) }}
        <small>gust {{ kt(day.gustKt) }}{{ day.gustKt === null ? '' : ' kt' }}</small>
      </span>
      <span class="forecast-days__sky">
        <UIcon :name="day.sky.icon" aria-hidden="true" />
        <span
          >{{ day.sky.label }}<small>{{ rain(day.precipitationMm) }}</small></span
        >
      </span>
      <UBadge
        v-if="day.runwayTag"
        class="forecast-days__runway"
        color="accent"
        variant="outline"
        :label="`RWY ${day.runwayTag}`"
      />
      <span v-else class="forecast-days__runway forecast-days__none">no hint</span>
    </li>
  </ol>
</template>

<style scoped>
.forecast-days {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}
.forecast-days__day {
  display: grid;
  grid-template-columns: auto 2rem minmax(0, 1fr) auto;
  grid-template-areas:
    'date compass wind runway'
    'date compass sky runway';
  gap: var(--space-1) var(--space-3);
  align-items: center;
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--color-border);
}
.forecast-days__day:last-child {
  border-bottom: 0;
}
.forecast-days__date {
  grid-area: date;
  white-space: nowrap;
  font-weight: var(--weight-medium);
}
.forecast-days__compass {
  grid-area: compass;
}
.forecast-days__wind {
  grid-area: wind;
  font-family: var(--font-mono);
}
.forecast-days__sky {
  grid-area: sky;
  display: flex;
  gap: var(--space-1);
  align-items: center;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.forecast-days small {
  margin-left: var(--space-2);
  white-space: nowrap;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.forecast-days__runway {
  grid-area: runway;
  font-family: var(--font-mono);
}
.forecast-days__none {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
