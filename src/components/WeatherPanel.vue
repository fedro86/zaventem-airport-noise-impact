<script setup lang="ts">
import { computed } from 'vue'
import {
  RUNWAY_HINT_DISCLAIMER,
  type RunwayGroup,
  type WeatherData
} from '../domain/weather'
import WindCompass from './WindCompass.vue'

export type PanelStatus = 'loading' | 'error' | 'empty' | 'ready'

const props = defineProps<{
  status: PanelStatus
  data: WeatherData | null
  errorMessage: string | null
  isRefreshing: boolean
}>()

const emit = defineEmits<{
  (e: 'refresh'): void
}>()

const current = computed(() => props.data?.current ?? null)
const forecast = computed(() => props.data?.forecast ?? [])
const partialNotices = computed(() => props.data?.partialNotices ?? [])

function formatKt(val: number | null): string {
  if (val == null || !Number.isFinite(val)) return '—'
  return `${Math.round(val)} kt`
}

function formatDir(deg: number | null, cardinal: string): string {
  if (deg == null || !Number.isFinite(deg)) return '—'
  return `${String(Math.round(deg)).padStart(3, '0')}° ${cardinal}`
}

function formatObservationTime(iso: string | null): string {
  if (!iso) return 'Time unavailable'
  const match = iso.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/)
  if (match) {
    return `${match[1]} ${match[2]} local`
  }
  return iso
}

function formatForecastDay(dateStr: string): string {
  const parts = dateStr.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr
  const dt = new Date(Date.UTC(parts[0]!, parts[1]! - 1, parts[2]!))
  try {
    return new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC'
    }).format(dt)
  } catch {
    return dateStr
  }
}

function formatPrecip(mm: number | null, prob: number | null): string {
  const mmText = mm != null && Number.isFinite(mm) ? `${mm.toFixed(1)} mm` : '—'
  if (prob != null && Number.isFinite(prob)) {
    return `${mmText} (${Math.round(prob)}%)`
  }
  return mmText
}

function runwayBadgeClass(group: RunwayGroup): string {
  if (group === '25') return 'bg-error/15 text-error border-error/40'
  if (group === '07') return 'bg-warning/15 text-warning border-warning/40'
  return 'bg-info/15 text-info border-info/40'
}
</script>

<template>
  <section
    class="rounded-xl bg-muted border border-default p-3.5 space-y-3.5"
    aria-label="EBBR wind and 3-day forecast"
    data-testid="weather-panel"
  >
    <div class="flex items-center justify-between gap-2">
      <div>
        <h2 class="text-xs font-semibold uppercase tracking-wider text-highlighted">
          EBBR Wind &amp; Runway Hint
        </h2>
        <p class="text-[11px] text-dimmed">
          Open-Meteo · knots · {{ data?.timezone ?? 'Europe/Brussels' }}
        </p>
      </div>

      <button
        type="button"
        class="px-2.5 py-1 rounded-md text-xs font-medium bg-elevated border border-default text-toned hover:text-highlighted hover:border-accented transition-colors disabled:opacity-50 cursor-pointer"
        :disabled="isRefreshing"
        data-testid="weather-refresh-btn"
        @click="emit('refresh')"
      >
        {{ isRefreshing ? 'Refreshing…' : 'Refresh' }}
      </button>
    </div>

    <!-- Loading state -->
    <div
      v-if="status === 'loading'"
      class="space-y-3 py-2"
      data-testid="weather-loading"
    >
      <div class="flex items-center gap-3">
        <div class="w-24 h-24 rounded-full bg-elevated animate-pulse shrink-0" />
        <div class="flex-1 space-y-2">
          <div class="h-4 w-28 rounded bg-elevated animate-pulse" />
          <div class="h-3 w-36 rounded bg-elevated animate-pulse" />
          <div class="h-3 w-24 rounded bg-elevated animate-pulse" />
        </div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div class="h-20 rounded-lg bg-elevated animate-pulse" />
        <div class="h-20 rounded-lg bg-elevated animate-pulse" />
        <div class="h-20 rounded-lg bg-elevated animate-pulse" />
      </div>
      <p class="text-xs text-muted">
        Loading EBBR wind and 3-day forecast…
      </p>
    </div>

    <!-- Error state -->
    <div
      v-else-if="status === 'error'"
      class="rounded-lg bg-error/10 border border-error/30 p-3 space-y-2"
      role="alert"
      data-testid="weather-error"
    >
      <p class="text-xs font-semibold text-error">
        Unable to load EBBR weather
      </p>
      <p class="text-xs text-toned leading-relaxed">
        {{ errorMessage || 'Open-Meteo could not be reached. The map and traffic layers remain active.' }}
      </p>
      <button
        type="button"
        class="px-2.5 py-1 rounded-md text-xs font-medium bg-elevated border border-error/40 text-highlighted hover:bg-accented transition-colors cursor-pointer"
        @click="emit('refresh')"
      >
        Retry weather
      </button>
    </div>

    <!-- Empty state -->
    <div
      v-else-if="status === 'empty'"
      class="rounded-lg bg-elevated border border-default p-3 space-y-1.5"
      data-testid="weather-empty"
    >
      <p class="text-xs font-medium text-highlighted">
        No wind observations available
      </p>
      <p class="text-xs text-muted">
        Open-Meteo returned an empty payload for EBBR. Try refreshing shortly.
      </p>
    </div>

    <!-- Ready state -->
    <div
      v-else
      class="space-y-3.5"
      data-testid="weather-ready"
    >
      <!-- Partial payload notice -->
      <div
        v-if="partialNotices.length > 0"
        class="rounded-md bg-warning/10 border border-warning/30 px-2.5 py-1.5 text-[11px] text-warning"
        data-testid="weather-partial-notice"
      >
        {{ partialNotices.join(' ') }}
      </div>

      <!-- Current observation block -->
      <div
        v-if="current"
        class="space-y-2.5"
        data-testid="current-wind-card"
      >
        <div class="flex items-center gap-3.5">
          <WindCompass
            :direction-deg="current.directionDeg"
            :speed-kt="current.speedKt"
            :active-runway-group="current.runwayHint.group"
          />

          <div class="min-w-0 flex-1 space-y-1.5">
            <div class="flex items-baseline justify-between gap-2">
              <span
                class="font-mono text-lg font-semibold text-highlighted"
                data-testid="current-wind-speed"
              >
                {{ formatKt(current.speedKt) }}
              </span>
              <span class="font-mono text-xs text-muted">
                Gust {{ formatKt(current.gustKt) }}
              </span>
            </div>

            <div class="text-xs text-toned font-mono">
              From {{ formatDir(current.directionDeg, current.cardinal) }}
            </div>

            <div class="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted">
              <span>{{ current.weather.label }}</span>
              <span class="font-mono text-[10px] text-dimmed">
                {{ formatObservationTime(current.time) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Wind-only runway hint card -->
        <div
          class="rounded-lg bg-elevated border border-default p-2.5 space-y-1"
          data-testid="current-runway-hint"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-medium text-muted">
              Wind-only runway hint
            </span>
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border"
              :class="runwayBadgeClass(current.runwayHint.group)"
              data-testid="current-runway-tag"
            >
              {{ current.runwayHint.tag }}
            </span>
          </div>
          <p class="text-xs font-medium text-highlighted">
            {{ current.runwayHint.corridorLabel }}
          </p>
          <p class="text-[11px] text-muted leading-snug">
            {{ current.runwayHint.reason }}
          </p>
        </div>
      </div>

      <div
        v-else
        class="rounded-lg bg-elevated border border-default p-2.5 text-xs text-muted"
        data-testid="current-wind-missing"
      >
        Current wind observation unavailable in this response.
      </div>

      <!-- Next 3 local days forecast (excluding today) -->
      <div class="space-y-2 pt-1 border-t border-muted">
        <div class="flex items-center justify-between">
          <h3 class="text-[11px] font-semibold uppercase tracking-wider text-toned">
            Next 3 Local Days
          </h3>
          <span class="text-[10px] text-dimmed">
            Excludes today
          </span>
        </div>

        <div
          v-if="forecast.length > 0"
          class="space-y-1.5"
          data-testid="forecast-list"
        >
          <div
            v-for="day in forecast"
            :key="day.date"
            class="rounded-lg bg-elevated border border-default px-2.5 py-2 space-y-1"
            data-testid="forecast-day-item"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-highlighted">
                {{ formatForecastDay(day.date) }}
              </span>
              <span
                class="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border"
                :class="runwayBadgeClass(day.runwayHint.group)"
              >
                {{ day.runwayHint.tag }}
              </span>
            </div>

            <div class="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px]">
              <div class="font-mono text-toned">
                {{ formatDir(day.windDirectionDeg, day.cardinal) }} · {{ formatKt(day.windSpeedMaxKt) }}
              </div>
              <div class="font-mono text-muted text-right">
                Gust {{ formatKt(day.windGustMaxKt) }}
              </div>
              <div class="text-muted truncate">
                {{ day.weather.label }}
              </div>
              <div class="font-mono text-dimmed text-right">
                Rain {{ formatPrecip(day.precipitationMm, day.precipitationProbabilityPct) }}
              </div>
            </div>
          </div>
        </div>

        <div
          v-else
          class="rounded-lg bg-elevated border border-default p-2.5 text-xs text-muted"
          data-testid="forecast-empty"
        >
          No upcoming 3-day forecast rows available.
        </div>
      </div>

      <p class="text-[10px] leading-snug text-dimmed">
        {{ RUNWAY_HINT_DISCLAIMER }} Needle points to where wind is coming from.
      </p>
    </div>
  </section>
</template>
