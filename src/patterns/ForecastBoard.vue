<script setup lang="ts">
/**
 * PATTERN (layer 3) — the next local days at EBBR, one row per day like a departures board:
 * the day, the sky, the dominant wind with its strongest speed and gust, precipitation, and the
 * runway the wind alone would hint. Missing fields show a dash. Props only.
 * Board: src/design-system/cases/patterns/ForecastBoard.ts.
 */
import { RUNWAYS } from '@/domain/airport'
import { runwayHint } from '@/domain/runwayHint'
import {
  compassPoint,
  dayLabel,
  skyFromWmo,
  type ForecastDay,
  type SkyKind,
} from '@/domain/weather'

defineProps<{ days: readonly ForecastDay[] }>()

/** Whole icon names, so the build bundles them. */
const SKY_ICONS: Record<SkyKind, string> = {
  clear: 'i-lucide-sun',
  partly: 'i-lucide-cloud-sun',
  cloudy: 'i-lucide-cloud',
  fog: 'i-lucide-cloud-fog',
  drizzle: 'i-lucide-cloud-drizzle',
  rain: 'i-lucide-cloud-rain',
  snow: 'i-lucide-cloud-snow',
  storm: 'i-lucide-cloud-lightning',
}

const kt = (value: number | null) => (value === null ? '—' : String(Math.round(value)))

function runwayOf(day: ForecastDay) {
  if (day.directionDeg === null || day.speedKt === null) return null
  const id = runwayHint(day.directionDeg, day.speedKt).runway
  return RUNWAYS.find((r) => r.id === id) ?? null
}
</script>

<template>
  <ol class="forecast-board">
    <li v-for="day in days" :key="day.date" class="forecast-board__row">
      <span class="forecast-board__day">{{ dayLabel(day.date) }}</span>
      <span class="forecast-board__sky">
        <template v-if="skyFromWmo(day.weatherCode)">
          <UIcon :name="SKY_ICONS[skyFromWmo(day.weatherCode)!.kind]" aria-hidden="true" />
          {{ skyFromWmo(day.weatherCode)!.label }}
        </template>
        <template v-else>—</template>
      </span>
      <span class="forecast-board__wind">
        <template v-if="day.directionDeg !== null">
          {{ compassPoint(day.directionDeg) }} {{ Math.round(day.directionDeg) }}°
        </template>
        <template v-else>—</template>
        {{ kt(day.speedKt) }} kt, gust {{ kt(day.gustKt) }}
      </span>
      <span class="forecast-board__rain">
        {{ day.precipitationMm === null ? '—' : `${day.precipitationMm.toFixed(1)} mm` }}
      </span>
      <span
        class="forecast-board__runway"
        :title="runwayOf(day)?.noiseArea"
        :aria-label="runwayOf(day) ? `Runway ${runwayOf(day)!.id} hinted` : 'No runway hint'"
      >
        {{ runwayOf(day)?.id ?? '—' }}
      </span>
    </li>
  </ol>
</template>

<style scoped>
.forecast-board {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--color-border);
}
.forecast-board__row {
  display: grid;
  grid-template-areas:
    'day sky runway'
    'wind rain runway';
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  gap: var(--space-1) var(--space-3);
  align-items: center;
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--color-border);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
}
.forecast-board__day {
  grid-area: day;
  font-weight: var(--weight-bold);
}
.forecast-board__sky {
  grid-area: sky;
  display: flex;
  gap: var(--space-1);
  align-items: center;
  color: var(--color-text-muted);
}
.forecast-board__wind {
  grid-area: wind;
}
.forecast-board__rain {
  grid-area: rain;
  color: var(--color-text-muted);
}
.forecast-board__runway {
  grid-area: runway;
  min-width: 2.75rem;
  padding: var(--space-1) var(--space-2);
  border: 2px solid var(--color-text);
  border-radius: var(--radius-sm);
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  text-align: center;
}
</style>
