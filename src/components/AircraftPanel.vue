<script setup lang="ts">
import { computed } from 'vue'
import { analyzeAircraftNoise, type AircraftRecord } from '../domain/noiseKernel'
import type { PanelStatus } from './WeatherPanel.vue'

export type AircraftDataSource = 'live' | 'sample'

const props = defineProps<{
  status: PanelStatus
  source: AircraftDataSource
  forcedSample: boolean
  fallbackActive: boolean
  pollingEnabled: boolean
  isRefreshing: boolean
  errorMessage: string | null
  lastUpdatedLabel: string | null
  aircraft: readonly AircraftRecord[]
  selectedIcao24: string | null
}>()

const emit = defineEmits<{
  (e: 'refresh'): void
  (e: 'toggle-polling'): void
  (e: 'switch-source', source: AircraftDataSource): void
  (e: 'select-aircraft', icao24: string): void
}>()

const sortedAircraft = computed(() =>
  props.aircraft
    .map(analyzeAircraftNoise)
    .sort((a, b) => b.peakWeight - a.peakWeight)
)

function formatAltitude(altM: number | null, onGround: boolean): string {
  if (onGround) return 'GND'
  if (altM == null) return '—'
  const ft = Math.round(altM * 3.28084)
  return `${ft.toLocaleString('en-US')} ft`
}

function formatSpeed(velocityMs: number | null): string {
  if (velocityMs == null) return '—'
  return `${Math.round(velocityMs * 1.94384)} kt`
}
</script>

<template>
  <section
    class="rounded-xl bg-muted border border-default p-3.5 space-y-3"
    aria-label="Aircraft traffic and noise contributors"
    data-testid="aircraft-panel"
  >
    <!-- Header row -->
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-highlighted">
            Aircraft Traffic
          </h2>
          <span
            class="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border"
            :class="
              source === 'live'
                ? 'bg-primary/15 text-primary border-primary/40'
                : 'bg-warning/15 text-warning border-warning/40'
            "
            data-testid="aircraft-source-badge"
          >
            {{ source === 'live' ? 'LIVE' : forcedSample ? 'SAMPLE (?sample=1)' : 'SAMPLE' }}
          </span>
        </div>
        <p class="text-[11px] text-dimmed">
          OpenSky Network · EBBR study window
          <span
            v-if="lastUpdatedLabel"
            class="font-mono"
          >
            · {{ lastUpdatedLabel }}
          </span>
        </p>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer"
          :class="
            pollingEnabled
              ? 'bg-primary/15 border-primary/40 text-primary'
              : 'bg-elevated border-default text-muted hover:text-highlighted'
          "
          :aria-pressed="pollingEnabled"
          data-testid="polling-toggle-btn"
          @click="emit('toggle-polling')"
        >
          {{ pollingEnabled ? 'Poll 30s: ON' : 'Poll 30s: OFF' }}
        </button>

        <button
          type="button"
          class="px-2.5 py-1 rounded-md text-[11px] font-medium bg-elevated border border-default text-toned hover:text-highlighted hover:border-accented transition-colors disabled:opacity-50 cursor-pointer"
          :disabled="isRefreshing"
          data-testid="aircraft-refresh-btn"
          @click="emit('refresh')"
        >
          {{ isRefreshing ? 'Loading…' : 'Refresh' }}
        </button>
      </div>
    </div>

    <!-- Source switcher -->
    <div class="flex items-center justify-between gap-2 text-[11px]">
      <div class="inline-flex rounded-md bg-elevated p-0.5 border border-default">
        <button
          type="button"
          class="px-2.5 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer"
          :class="
            source === 'live'
              ? 'bg-accented text-highlighted'
              : 'text-muted hover:text-toned'
          "
          data-testid="switch-live-btn"
          @click="emit('switch-source', 'live')"
        >
          Live OpenSky
        </button>
        <button
          type="button"
          class="px-2.5 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer"
          :class="
            source === 'sample'
              ? 'bg-accented text-highlighted'
              : 'text-muted hover:text-toned'
          "
          data-testid="switch-sample-btn"
          @click="emit('switch-source', 'sample')"
        >
          Bundled Sample
        </button>
      </div>

      <span class="font-mono text-muted">
        {{ aircraft.length }} tracked
      </span>
    </div>

    <!-- Loading state -->
    <div
      v-if="status === 'loading'"
      class="space-y-2 py-2"
      data-testid="aircraft-loading"
    >
      <div class="h-10 rounded-lg bg-elevated animate-pulse" />
      <div class="h-10 rounded-lg bg-elevated animate-pulse" />
      <div class="h-10 rounded-lg bg-elevated animate-pulse" />
      <p class="text-xs text-muted">
        Querying OpenSky Network around EBBR…
      </p>
    </div>

    <!-- Error banner (can accompany bundled sample fallback!) -->
    <div
      v-if="errorMessage && (status === 'error' || fallbackActive)"
      class="rounded-lg bg-warning/10 border border-warning/35 p-2.5 space-y-1.5"
      role="alert"
      data-testid="aircraft-error"
    >
      <div class="flex items-center justify-between gap-2">
        <p class="text-xs font-semibold text-warning">
          OpenSky unreachable
        </p>
        <button
          type="button"
          class="px-2 py-0.5 rounded text-[11px] font-medium bg-elevated border border-warning/40 text-highlighted hover:bg-accented cursor-pointer"
          @click="emit('switch-source', 'live')"
        >
          Retry live
        </button>
      </div>
      <p class="text-[11px] text-toned leading-snug">
        {{ errorMessage }}
        <span v-if="fallbackActive">
          Showing bundled EBBR sample tracks on the map so the noise field stays usable.
        </span>
      </p>
    </div>

    <!-- Empty state -->
    <div
      v-if="status === 'empty'"
      class="rounded-lg bg-elevated border border-default p-3 space-y-2"
      data-testid="aircraft-empty"
    >
      <p class="text-xs font-medium text-highlighted">
        No aircraft reported in study window
      </p>
      <p class="text-[11px] text-muted leading-snug">
        OpenSky returned zero positions inside the EBBR bounding box right now.
      </p>
      <button
        type="button"
        class="px-2.5 py-1 rounded-md text-xs font-medium bg-accented border border-accented text-highlighted hover:opacity-90 cursor-pointer"
        @click="emit('switch-source', 'sample')"
      >
        Load bundled sample
      </button>
    </div>

    <!-- Ready state (or error+fallback with sample list) -->
    <div
      v-if="sortedAircraft.length > 0 && status !== 'loading'"
      class="space-y-1.5 max-h-[280px] overflow-y-auto pr-0.5"
      data-testid="aircraft-ready"
    >
      <button
        v-for="item in sortedAircraft"
        :key="item.aircraft.icao24"
        type="button"
        class="w-full text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer"
        :class="
          selectedIcao24 === item.aircraft.icao24
            ? 'bg-accented border-warning/60'
            : 'bg-elevated border-default hover:border-accented'
        "
        data-testid="aircraft-row"
        @click="emit('select-aircraft', item.aircraft.icao24)"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="font-mono text-xs font-semibold text-highlighted truncate">
              {{ item.aircraft.callsign }}
            </span>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-default text-muted border border-muted">
              {{ item.noise.matchedCode }}
            </span>
          </div>
          <span class="font-mono text-xs font-medium text-warning shrink-0">
            ~{{ item.noise.dbA }} dB(A)
          </span>
        </div>

        <div class="mt-1 flex items-center justify-between gap-2 text-[11px] font-mono text-muted">
          <span>{{ formatAltitude(item.aircraft.altitudeM, item.aircraft.onGround) }}</span>
          <span>{{ formatSpeed(item.aircraft.velocityMs) }}</span>
          <span class="text-dimmed">wt {{ item.peakWeight.toFixed(2) }}</span>
        </div>
      </button>
    </div>
  </section>
</template>
