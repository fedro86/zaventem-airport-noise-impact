<script setup lang="ts">
/**
 * PATTERN (layer 3) — the next local days as flight progress strips: one strip per day, read
 * left to right like a controller's strip (day, wind, gust, sky, rain, and the runway the wind
 * would favour in the last box). Props only; the view picks the days (domain `nextDays`).
 * Board: src/design-system/cases/patterns/ForecastStrips.ts.
 */
import RunwayTag from '@/components/RunwayTag.vue'
import SkyLabel from '@/components/SkyLabel.vue'
import WindCompass from '@/components/WindCompass.vue'
import { runwayHint } from '@/domain/runway'
import { compassPoint } from '@/domain/weather'

export interface ForecastStrip {
  /** Local date `YYYY-MM-DD`. */
  date: string
  directionDeg: number | null
  speedKt: number | null
  gustKt: number | null
  weatherCode: number | null
  precipitationMm: number | null
}

defineProps<{ days: ForecastStrip[] }>()

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' })
const dayMonth = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
const asDate = (iso: string) => new Date(`${iso}T12:00:00Z`)

const runwayOf = (day: ForecastStrip) =>
  day.directionDeg === null || day.speedKt === null
    ? null
    : runwayHint(day.directionDeg, day.speedKt).runway

const windText = (day: ForecastStrip) => {
  const parts = [
    day.directionDeg === null ? null : compassPoint(day.directionDeg),
    day.speedKt === null ? null : `${Math.round(day.speedKt)} kt`,
  ].filter(Boolean)
  return parts.length ? parts.join(' ') : 'wind not reported'
}

const rain = (mm: number | null) =>
  mm === null ? 'rain not reported' : mm < 0.1 ? 'dry' : `${mm.toFixed(1)} mm`
</script>

<template>
  <ol class="strips" aria-label="Forecast for the next days">
    <li v-for="day in days" :key="day.date" class="strip">
      <div class="strip__day">
        <span class="strip__weekday">{{ weekday.format(asDate(day.date)) }}</span>
        <span class="strip__date">{{ dayMonth.format(asDate(day.date)) }}</span>
      </div>
      <div class="strip__wind">
        <WindCompass :direction-deg="day.directionDeg" size="sm" />
        <div>
          <div class="strip__value">{{ windText(day) }}</div>
          <div class="strip__sub">
            {{ day.gustKt === null ? 'no gust data' : `gusts ${Math.round(day.gustKt)} kt` }}
          </div>
        </div>
      </div>
      <div class="strip__sky">
        <SkyLabel :code="day.weatherCode" />
        <div class="strip__sub">{{ rain(day.precipitationMm) }}</div>
      </div>
      <div class="strip__runway">
        <RunwayTag :runway="runwayOf(day)" size="sm" />
      </div>
    </li>
  </ol>
</template>

<style scoped>
.strips {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.strip {
  display: grid;
  grid-template-columns: 3.5rem minmax(0, 1.2fr) minmax(0, 1fr) auto;
  align-items: stretch;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  font-size: var(--text-sm);
}
.strip > * {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: var(--space-2);
}
.strip > * + * {
  border-left: 1px solid var(--color-border);
}
.strip__day {
  align-items: flex-start;
}
.strip__weekday {
  font-weight: var(--weight-bold);
}
.strip__date,
.strip__sub {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.strip__wind {
  flex-direction: row !important;
  gap: var(--space-2);
  align-items: center;
  justify-content: flex-start !important;
}
.strip__value {
  font-family: var(--font-mono);
  font-weight: var(--weight-medium);
  white-space: nowrap;
}
.strip__runway {
  align-items: center;
}
</style>
