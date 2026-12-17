<script setup lang="ts">
/**
 * PATTERN (layer 3) — the next local days as rows of a departures board: day, dominant wind
 * (needle, direction, speed), gust, sky, precipitation, and the runway the wind favours.
 * Props only. Board: src/design-system/cases/patterns/ForecastDays.ts.
 */
import RunwayTag from '@/components/RunwayTag.vue'
import WindNeedle from '@/components/WindNeedle.vue'
import { runwayHint } from '@/domain/runwayHint'
import { AIRPORT_TIME_ZONE, compassPoint, skyFor, type DayForecast } from '@/domain/weather'

defineProps<{ days: DayForecast[] }>()

const weekday = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: AIRPORT_TIME_ZONE,
  })
</script>

<template>
  <table class="forecast-days">
    <caption class="sr-only">
      Forecast for the next days at EBBR, with the runway the wind favours
    </caption>
    <thead>
      <tr>
        <th scope="col">Day</th>
        <th scope="col">Wind</th>
        <th scope="col">Sky</th>
        <th scope="col" class="forecast-days__rwy">Runway</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="day in days" :key="day.date">
        <th scope="row" class="forecast-days__day">{{ weekday(day.date) }}</th>
        <td>
          <span class="forecast-days__wind">
            <WindNeedle :from-deg="day.fromDeg" size="sm" />
            <span>
              {{ compassPoint(day.fromDeg) }} {{ Math.round(day.speedKt) }} kt
              <span class="forecast-days__muted">
                {{ day.gustKt === null ? 'gust —' : `gust ${Math.round(day.gustKt)}` }}
              </span>
            </span>
          </span>
        </td>
        <td>
          <span class="forecast-days__sky">
            <UIcon
              :name="skyFor(day.weatherCode).icon"
              :aria-label="skyFor(day.weatherCode).label"
            />
            <span class="forecast-days__muted">
              {{ day.precipitationMm === null ? '— mm' : `${day.precipitationMm.toFixed(1)} mm` }}
            </span>
          </span>
        </td>
        <td class="forecast-days__rwy">
          <RunwayTag :runway="runwayHint(day.fromDeg, day.speedKt).runway" size="sm" />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.forecast-days {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
}
.forecast-days th,
.forecast-days td {
  padding: var(--space-2) var(--space-1);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
  vertical-align: middle;
}
.forecast-days thead th {
  padding-top: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
}
.forecast-days tbody tr:last-child > * {
  border-bottom: 0;
}
.forecast-days__day {
  font-weight: var(--weight-medium);
  white-space: nowrap;
}
.forecast-days__wind,
.forecast-days__sky {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.forecast-days__wind > span {
  white-space: nowrap;
}
.forecast-days__muted {
  white-space: nowrap;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.forecast-days__wind .forecast-days__muted {
  display: block;
}
.forecast-days .forecast-days__rwy {
  text-align: right;
}
</style>
