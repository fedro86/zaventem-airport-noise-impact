<script setup lang="ts">
/**
 * PATTERN (layer 3) — the next local days, one line each: dominant wind (an arrow pointing to
 * where it comes from), strongest gust, sky, precipitation and the runway tag of the
 * wind-only hint for that day's dominant wind. Props only.
 * Board: src/design-system/cases/patterns/ForecastDays.ts.
 */
import RunwayMark from '@/components/RunwayMark.vue'
import { runwayHint } from '@/domain/runwayHint'
import { compassPoint, skyFromCode, type DayForecast } from '@/domain/weather'

defineProps<{ days: readonly DayForecast[] }>()

/** "Thu 17 Dec" from a local date, the same in every time zone. */
function dayName(date: string): string {
  const parsed = new Date(`${date}T12:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

const kt = (v: number | null) => (v === null ? '–' : String(Math.round(v)))
const mm = (v: number | null) => (v === null ? '–' : v.toFixed(1))
const hint = (day: DayForecast) =>
  day.directionDeg === null || day.speedKt === null
    ? null
    : runwayHint(day.directionDeg, day.speedKt).runway
</script>

<template>
  <ol class="forecast-days">
    <li v-for="day in days" :key="day.date" class="forecast-days__day">
      <time class="forecast-days__date" :datetime="day.date">{{ dayName(day.date) }}</time>
      <span class="forecast-days__wind">
        <svg
          v-if="day.directionDeg !== null"
          class="forecast-days__arrow"
          viewBox="0 0 16 16"
          aria-hidden="true"
        >
          <path :transform="`rotate(${day.directionDeg} 8 8)`" d="M8 1 L12 8 H9 V15 H7 V8 H4 Z" />
        </svg>
        <span>
          {{ day.directionDeg === null ? '–' : compassPoint(day.directionDeg) }}
          {{ kt(day.speedKt) }} kt
        </span>
        <span class="forecast-days__muted">gust {{ kt(day.gustKt) }}</span>
      </span>
      <span class="forecast-days__sky">
        <UIcon :name="skyFromCode(day.weatherCode).icon" aria-hidden="true" />
        <span>{{ skyFromCode(day.weatherCode).label }}</span>
        <span class="forecast-days__muted">{{ mm(day.precipitationMm) }} mm</span>
      </span>
      <RunwayMark v-if="hint(day)" class="forecast-days__runway" :runway="hint(day)!" size="sm" />
      <span v-else class="forecast-days__muted forecast-days__runway">no hint</span>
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
  grid-template-areas:
    'date runway'
    'wind runway'
    'sky runway';
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-1) var(--space-3);
  align-items: center;
  padding: var(--space-3) 0;
  border-bottom: 1px dashed var(--color-border);
  font-size: var(--text-sm);
}
.forecast-days__day:last-child {
  border-bottom: 0;
}
.forecast-days__date {
  grid-area: date;
  font-weight: var(--weight-heading);
}
.forecast-days__wind,
.forecast-days__sky {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  align-items: center;
  font-family: var(--font-mono);
}
.forecast-days__wind {
  grid-area: wind;
}
.forecast-days__sky {
  grid-area: sky;
}
.forecast-days__arrow {
  width: 1rem;
  height: 1rem;
  fill: var(--color-warning);
}
.forecast-days__muted {
  color: var(--color-text-muted);
}
.forecast-days__runway {
  grid-area: runway;
}
</style>
