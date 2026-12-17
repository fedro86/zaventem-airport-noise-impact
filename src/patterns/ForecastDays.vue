<script setup lang="ts">
/**
 * PATTERN (layer 3) — the next local days as rows of a departures board: the day, its dominant
 * wind and gust in knots, the sky and precipitation, and the runway the wind favours.
 * Props only. Board: src/design-system/cases/patterns/ForecastDays.ts.
 */
import WindCompass from '@/components/WindCompass.vue'
import RunwayTag from '@/components/RunwayTag.vue'
import type { DayForecast, Sky } from '@/domain/traffic'
import { compassPoint } from '@/domain/weather'

defineProps<{ days: readonly DayForecast[] }>()

/** Whole icon names, so the build bundles them (AGENTS.md > Nuxt UI). */
const SKY_ICONS: Record<Sky['kind'], string> = {
  clear: 'i-lucide-sun',
  partly: 'i-lucide-cloud-sun',
  overcast: 'i-lucide-cloud',
  fog: 'i-lucide-cloud-fog',
  drizzle: 'i-lucide-cloud-drizzle',
  rain: 'i-lucide-cloud-rain',
  snow: 'i-lucide-cloud-snow',
  storm: 'i-lucide-cloud-lightning',
}

/** "Fri 18", from a local date; computed in UTC so the browser's zone can't shift the day. */
function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
</script>

<template>
  <ol class="forecast-days">
    <li v-for="day in days" :key="day.date" class="forecast-days__row">
      <span class="forecast-days__day">{{ dayLabel(day.date) }}</span>
      <span class="forecast-days__wind">
        <WindCompass :direction-deg="day.directionDeg" size="sm" />
        <span>
          <strong>{{ compassPoint(day.directionDeg) }} {{ Math.round(day.speedKt) }} kt</strong>
          <span class="forecast-days__muted">
            {{ day.gustKt === null ? 'gusts not reported' : `gusts ${Math.round(day.gustKt)} kt` }}
          </span>
        </span>
      </span>
      <span class="forecast-days__sky">
        <UIcon v-if="day.sky" :name="SKY_ICONS[day.sky.kind]" class="forecast-days__icon" />
        <span>
          {{ day.sky?.label ?? 'Sky not reported' }}
          <span class="forecast-days__muted">
            {{ day.precipitationMm === null ? '' : `${day.precipitationMm.toFixed(1)} mm` }}
          </span>
        </span>
      </span>
      <RunwayTag class="forecast-days__runway" :runway="day.hint.runway" size="sm" />
    </li>
  </ol>
</template>

<style scoped>
.forecast-days {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}
.forecast-days__row {
  display: grid;
  grid-template-areas:
    'day wind runway'
    'day sky runway';
  grid-template-columns: 3.5em minmax(0, 1fr) auto;
  gap: var(--space-1) var(--space-3);
  align-items: center;
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--color-border);
  font-size: var(--text-sm);
}
.forecast-days__row:last-child {
  border-bottom: 0;
}
.forecast-days__day {
  grid-area: day;
  font-family: var(--font-mono);
  text-transform: uppercase;
}
.forecast-days__wind {
  grid-area: wind;
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.forecast-days__wind > span,
.forecast-days__sky > span {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-2);
  align-items: baseline;
}
.forecast-days__sky {
  grid-area: sky;
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.forecast-days__icon {
  flex: none;
  width: 1.25em;
  height: 1.25em;
  color: var(--color-text-muted);
}
.forecast-days__runway {
  grid-area: runway;
}
.forecast-days__muted {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
