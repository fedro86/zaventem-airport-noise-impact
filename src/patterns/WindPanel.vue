<script setup lang="ts">
/**
 * PATTERN (layer 3) — composes WindCompass + Nuxt UI components; pure props + emit only.
 * Displays current EBBR wind, compass needle, wind-only runway hint, and next 3 local forecast days
 * (excluding today), with explicit loading, error, empty and ready states.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import { computed } from 'vue'
import WindCompass from '@/components/WindCompass.vue'
import EmptyState from '@/patterns/EmptyState.vue'
import { degreesToCardinal } from '@/domain/units'
import type { PanelStatus, RunwayGroup, WeatherPayload } from '@/domain/types'

const props = withDefaults(
  defineProps<{
    status: PanelStatus
    weather: WeatherPayload | null
    errorMessage?: string | null
    refreshing?: boolean
  }>(),
  {
    errorMessage: null,
    refreshing: false,
  },
)

const emit = defineEmits<{
  refresh: []
}>()

const hasCurrent = computed(
  () => props.weather?.current !== null && props.weather?.current !== undefined,
)
const hasDaily = computed(() => (props.weather?.daily.length ?? 0) > 0)

function runwayBadgeColor(group: RunwayGroup | undefined): 'primary' | 'warning' | 'secondary' {
  if (group === '25') return 'primary'
  if (group === '07') return 'warning'
  return 'secondary'
}

function formatObservedTime(iso: string): string {
  // Open-Meteo returns local Europe/Brussels ISO strings like "2026-12-16T14:30"
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/.exec(iso)
  if (match) {
    const parsed = new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00Z`)
    if (!Number.isNaN(parsed.getTime())) {
      const day = new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      }).format(parsed)
      return `${day}, ${match[4]} local`
    }
    return `${match[1]}-${match[2]}-${match[3]} ${match[4]}`
  }
  return iso
}

function formatForecastDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T12:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(parsed)
}
</script>

<template>
  <section class="wind-panel" aria-label="EBBR wind and runway forecast">
    <header class="wind-panel__header">
      <div>
        <h2 class="wind-panel__title">Wind &amp; runway hint</h2>
        <p class="wind-panel__subtitle">EBBR · Open-Meteo (knots)</p>
      </div>
      <UButton
        color="neutral"
        variant="outline"
        size="xs"
        icon="i-lucide-refresh-cw"
        :loading="refreshing || status === 'loading'"
        aria-label="Refresh weather"
        @click="emit('refresh')"
      >
        Refresh
      </UButton>
    </header>

    <!-- Loading state -->
    <div v-if="status === 'loading'" class="wind-panel__loading" aria-busy="true">
      <div class="wind-panel__skeleton-hero">
        <USkeleton class="h-24 w-24 rounded-full" />
        <div class="wind-panel__skeleton-lines">
          <USkeleton class="h-6 w-28" />
          <USkeleton class="h-4 w-40" />
          <USkeleton class="h-4 w-32" />
        </div>
      </div>
      <USkeleton class="h-14 w-full" />
      <div class="wind-panel__skeleton-days">
        <USkeleton class="h-11 w-full" />
        <USkeleton class="h-11 w-full" />
        <USkeleton class="h-11 w-full" />
      </div>
    </div>

    <!-- Error state -->
    <div v-else-if="status === 'error'" class="wind-panel__feedback">
      <UAlert
        color="error"
        variant="soft"
        icon="i-lucide-cloud-off"
        title="Weather unavailable"
        :description="errorMessage ?? 'Could not load wind data from Open-Meteo.'"
      />
      <UButton
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-refresh-cw"
        @click="emit('refresh')"
      >
        Retry weather
      </UButton>
    </div>

    <!-- Empty state -->
    <EmptyState
      v-else-if="status === 'empty' || (!hasCurrent && !hasDaily)"
      title="No wind observations"
      description="Open-Meteo returned an empty payload for EBBR. Try refreshing."
      action-label="Refresh weather"
      @action="emit('refresh')"
    />

    <!-- Ready state (resilient to partial payloads where either current or daily is missing) -->
    <div v-else class="wind-panel__body">
      <div v-if="weather?.current" class="wind-panel__current">
        <WindCompass
          :direction-deg="weather.current.directionDeg"
          :speed-kt="weather.current.speedKt"
          :active-runway-group="weather.current.runwayHint.group"
          size="md"
        />

        <div class="wind-panel__metrics">
          <div class="wind-panel__speed-row">
            <span class="wind-panel__speed">{{ weather.current.speedKt }}</span>
            <span class="wind-panel__unit">kt</span>
            <span v-if="weather.current.gustKt !== null" class="wind-panel__gust">
              G {{ weather.current.gustKt }} kt
            </span>
          </div>

          <div class="wind-panel__sky">
            <UIcon :name="weather.current.sky.icon" class="wind-panel__sky-icon" />
            <span>{{ weather.current.sky.label }}</span>
          </div>

          <dl class="wind-panel__meta">
            <div>
              <dt>From</dt>
              <dd>
                {{ String(weather.current.directionDeg).padStart(3, '0') }}°
                {{ degreesToCardinal(weather.current.directionDeg) }}
              </dd>
            </div>
            <div>
              <dt>Observed</dt>
              <dd>{{ formatObservedTime(weather.current.observedAt) }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <p v-else class="wind-panel__partial-note">
        Current wind observation is missing from this response.
      </p>

      <!-- Wind-only runway hint -->
      <div v-if="weather?.current" class="wind-panel__runway">
        <div class="wind-panel__runway-top">
          <span class="wind-panel__section-label">Wind-only runway hint</span>
          <UBadge :color="runwayBadgeColor(weather.current.runwayHint.group)" variant="soft">
            {{ weather.current.runwayHint.tag }}
          </UBadge>
        </div>
        <p class="wind-panel__corridor">{{ weather.current.runwayHint.corridor }}</p>
        <p class="wind-panel__reason">{{ weather.current.runwayHint.reason }}</p>
        <div class="wind-panel__components">
          <span>HW {{ weather.current.runwayHint.headwindKt }} kt</span>
          <span>TW {{ weather.current.runwayHint.tailwindKt }} kt</span>
          <span>XW {{ weather.current.runwayHint.crosswindKt }} kt</span>
        </div>
        <p class="wind-panel__caveat">
          Wind-only heuristic (RWY 25 kept ≤ 5 kt tailwind &amp; ≤ 2 kt extra headwind, or &lt; 3
          kt). Real runway use also depends on ATC and time rules.
        </p>
      </div>

      <!-- Next 3 local days (excluding today) -->
      <div class="wind-panel__forecast">
        <div class="wind-panel__forecast-head">
          <span class="wind-panel__section-label">Next 3 local days</span>
          <span class="wind-panel__forecast-note">Excluding today</span>
        </div>

        <ul v-if="hasDaily" class="wind-panel__days">
          <li v-for="day in weather?.daily" :key="day.date" class="wind-panel__day">
            <div class="wind-panel__day-primary">
              <span class="wind-panel__day-date">{{ formatForecastDate(day.date) }}</span>
              <span class="wind-panel__day-sky">
                <UIcon :name="day.sky.icon" class="wind-panel__sky-icon" />
                {{ day.sky.label }}
              </span>
            </div>

            <div class="wind-panel__day-metrics">
              <span class="wind-panel__day-wind">
                <template v-if="day.windDirectionDominantDeg !== null">
                  {{ degreesToCardinal(day.windDirectionDominantDeg) }}
                  {{ String(day.windDirectionDominantDeg).padStart(3, '0') }}°
                </template>
                <template v-else>—</template>
                ·
                <template v-if="day.windSpeedMaxKt !== null">{{ day.windSpeedMaxKt }} kt</template>
                <template v-else>—</template>
                <template v-if="day.windGustMaxKt !== null">
                  (G {{ day.windGustMaxKt }} kt)
                </template>
              </span>

              <span class="wind-panel__day-precip">
                <UIcon name="i-lucide-droplets" class="wind-panel__precip-icon" />
                <template v-if="day.precipitationSumMm !== null">
                  {{ day.precipitationSumMm }} mm
                </template>
                <template v-else>—</template>
                <template v-if="day.precipitationProbabilityMaxPct !== null">
                  ({{ day.precipitationProbabilityMaxPct }}%)
                </template>
              </span>
            </div>

            <div class="wind-panel__day-tag">
              <UBadge
                v-if="day.runwayHint"
                :color="runwayBadgeColor(day.runwayHint.group)"
                variant="outline"
                size="sm"
              >
                {{ day.runwayHint.tag }}
              </UBadge>
              <UBadge v-else color="neutral" variant="outline" size="sm">RWY —</UBadge>
            </div>
          </li>
        </ul>

        <p v-else class="wind-panel__partial-note">
          3-day forecast unavailable in this partial response.
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.wind-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4);
  min-width: 0;
}
.wind-panel__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-2);
}
.wind-panel__title {
  margin: 0;
  font-size: var(--text-md);
  font-weight: var(--weight-heading);
  color: var(--color-text);
}
.wind-panel__subtitle {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.wind-panel__loading,
.wind-panel__feedback,
.wind-panel__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.wind-panel__skeleton-hero {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}
.wind-panel__skeleton-lines {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  flex: 1;
}
.wind-panel__skeleton-days {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.wind-panel__current {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-4);
}
.wind-panel__metrics {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
  flex: 1;
}
.wind-panel__speed-row {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-1);
}
.wind-panel__speed {
  font-family: var(--font-mono);
  font-size: var(--text-2xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
.wind-panel__unit {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.wind-panel__gust {
  margin-left: var(--space-2);
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-warning-text);
  font-variant-numeric: tabular-nums;
}
.wind-panel__sky {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-text);
}
.wind-panel__sky-icon,
.wind-panel__precip-icon {
  flex-shrink: 0;
  color: var(--color-text-muted);
}
.wind-panel__meta {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-1) var(--space-3);
  margin: 0;
  font-size: var(--text-xs);
}
.wind-panel__meta > div {
  display: contents;
}
.wind-panel__meta dt {
  color: var(--color-text-muted);
}
.wind-panel__meta dd {
  margin: 0;
  font-family: var(--font-mono);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.wind-panel__runway {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.wind-panel__runway-top,
.wind-panel__forecast-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2);
}
.wind-panel__section-label {
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
  color: var(--color-text-muted);
}
.wind-panel__forecast-note {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.wind-panel__corridor {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text);
}
.wind-panel__reason {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.wind-panel__components {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
.wind-panel__caveat,
.wind-panel__partial-note {
  margin: var(--space-1) 0 0;
  font-size: var(--text-xs);
  line-height: var(--leading-tight);
  color: var(--color-text-muted);
}
.wind-panel__forecast {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.wind-panel__days {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  overflow: hidden;
}
.wind-panel__day {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    'primary tag'
    'metrics tag';
  align-items: center;
  gap: var(--space-1) var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--color-border);
}
.wind-panel__day:last-child {
  border-bottom: 0;
}
.wind-panel__day-primary {
  grid-area: primary;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.wind-panel__day-date {
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text);
}
.wind-panel__day-sky {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.wind-panel__day-metrics {
  grid-area: metrics;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-3);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}
.wind-panel__day-precip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
.wind-panel__day-tag {
  grid-area: tag;
}
</style>
