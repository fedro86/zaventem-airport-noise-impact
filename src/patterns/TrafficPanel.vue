<script setup lang="ts">
/**
 * PATTERN (layer 3) — composes Nuxt UI components; pure props + emit only.
 * Displays OpenSky live vs bundled sample traffic status, opt-in 30s polling switch,
 * fallback notices, selectable aircraft list, and the placeholder dB(A) reference table.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import { computed, ref } from 'vue'
import EmptyState from '@/patterns/EmptyState.vue'
import {
  NOISE_REFERENCE_ROWS,
  PLACEHOLDER_DB_DISCLAIMER,
  RELATIVE_FIELD_DISCLAIMER,
  estimateAircraftNoise,
} from '@/domain/noiseTable'
import { metersToFeet } from '@/domain/units'
import type { AircraftState, PanelStatus, TrafficSource } from '@/domain/types'

const props = withDefaults(
  defineProps<{
    status: PanelStatus
    source: TrafficSource
    aircraft: AircraftState[]
    selectedIcao24?: string | null
    pollingEnabled: boolean
    forcedSample?: boolean
    errorMessage?: string | null
    lastUpdated?: string | null
    refreshing?: boolean
  }>(),
  {
    selectedIcao24: null,
    forcedSample: false,
    errorMessage: null,
    lastUpdated: null,
    refreshing: false,
  },
)

const emit = defineEmits<{
  togglePolling: [enabled: boolean]
  fetchLive: []
  useSample: []
  selectAircraft: [icao24: string | null]
}>()

const showNoiseTable = ref(false)

const airborneCount = computed(() => props.aircraft.filter((a) => !a.onGround).length)

const rankedAircraft = computed(() =>
  props.aircraft
    .map((ac) => ({
      aircraft: ac,
      noise: estimateAircraftNoise({ typeCode: ac.typeCode, category: ac.category }),
    }))
    .sort((a, b) => {
      const altA = a.aircraft.altitudeM ?? 99_999
      const altB = b.aircraft.altitudeM ?? 99_999
      return altA - altB
    }),
)

function formatAltitude(ac: AircraftState): string {
  if (ac.onGround) return 'GND'
  if (ac.altitudeM === null) return '—'
  return `${Math.round(metersToFeet(ac.altitudeM)).toLocaleString('en-US')} ft`
}

function toggleSelection(icao24: string) {
  emit('selectAircraft', props.selectedIcao24 === icao24 ? null : icao24)
}
</script>

<template>
  <section class="traffic-panel" aria-label="Aircraft traffic and placeholder noise model">
    <header class="traffic-panel__header">
      <div>
        <h2 class="traffic-panel__title">Aircraft &amp; noise model</h2>
        <p class="traffic-panel__subtitle">
          <template v-if="forcedSample">Forced sample via ?sample=1</template>
          <template v-else-if="source === 'live'">OpenSky Network · EBBR study box</template>
          <template v-else>Bundled sample tracks</template>
        </p>
      </div>
      <UBadge :color="source === 'live' ? 'success' : 'warning'" variant="soft" size="sm">
        {{ source === 'live' ? 'Live' : 'Sample' }}
      </UBadge>
    </header>

    <!-- Controls: opt-in 30s polling + manual live/sample actions -->
    <div class="traffic-panel__controls">
      <div class="traffic-panel__poll-row">
        <USwitch
          :model-value="pollingEnabled"
          :disabled="forcedSample"
          size="sm"
          label="Poll OpenSky every 30s"
          @update:model-value="(val: boolean) => emit('togglePolling', val)"
        />
      </div>

      <div class="traffic-panel__actions">
        <UButton
          v-if="!forcedSample"
          color="neutral"
          variant="outline"
          size="xs"
          icon="i-lucide-radar"
          :loading="refreshing || status === 'loading'"
          @click="emit('fetchLive')"
        >
          Fetch live
        </UButton>
        <UButton
          v-if="source === 'live' && !forcedSample"
          color="neutral"
          variant="ghost"
          size="xs"
          icon="i-lucide-plane"
          @click="emit('useSample')"
        >
          Use sample
        </UButton>
      </div>
    </div>

    <!-- Fallback or unreachable OpenSky notice -->
    <UAlert
      v-if="errorMessage"
      color="warning"
      variant="soft"
      icon="i-lucide-wifi-off"
      :title="source === 'sample' ? 'OpenSky unreachable — showing sample' : 'OpenSky notice'"
      :description="errorMessage"
    />

    <!-- Loading state -->
    <div
      v-if="status === 'loading' && aircraft.length === 0"
      class="traffic-panel__loading"
      aria-busy="true"
    >
      <USkeleton class="h-10 w-full" />
      <USkeleton class="h-10 w-full" />
      <USkeleton class="h-10 w-full" />
    </div>

    <!-- Error state with no aircraft -->
    <div v-else-if="status === 'error' && aircraft.length === 0" class="traffic-panel__feedback">
      <div class="traffic-panel__actions">
        <UButton color="neutral" variant="outline" size="sm" @click="emit('fetchLive')">
          Retry live
        </UButton>
        <UButton color="primary" variant="soft" size="sm" @click="emit('useSample')">
          Show sample tracks
        </UButton>
      </div>
    </div>

    <!-- Empty airspace state -->
    <EmptyState
      v-else-if="status === 'empty' || aircraft.length === 0"
      title="No aircraft in study window"
      description="OpenSky reported zero aircraft around EBBR right now."
      action-label="Load sample tracks"
      @action="emit('useSample')"
    />

    <!-- Ready state: summary + selectable flights list -->
    <div v-else class="traffic-panel__body">
      <div class="traffic-panel__summary">
        <span>
          <strong>{{ airborneCount }}</strong> airborne / {{ aircraft.length }} tracked
        </span>
        <span v-if="lastUpdated" class="traffic-panel__updated">{{ lastUpdated }}</span>
      </div>

      <ul class="traffic-panel__list" aria-label="Tracked aircraft">
        <li v-for="item in rankedAircraft" :key="item.aircraft.icao24">
          <button
            type="button"
            class="traffic-panel__row"
            :class="{ 'traffic-panel__row--selected': selectedIcao24 === item.aircraft.icao24 }"
            @click="toggleSelection(item.aircraft.icao24)"
          >
            <span class="traffic-panel__callsign">{{ item.aircraft.callsign }}</span>
            <span class="traffic-panel__type">{{ item.noise.matchedKey }}</span>
            <span class="traffic-panel__alt">{{ formatAltitude(item.aircraft) }}</span>
            <span class="traffic-panel__db">~{{ item.noise.dbA }} dB</span>
          </button>
        </li>
      </ul>
    </div>

    <!-- Placeholder dB(A) reference table & disclaimers -->
    <div class="traffic-panel__model">
      <button
        type="button"
        class="traffic-panel__model-toggle"
        :aria-expanded="showNoiseTable"
        @click="showNoiseTable = !showNoiseTable"
      >
        <span>Placeholder dB(A) lookup table</span>
        <UIcon :name="showNoiseTable ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" />
      </button>

      <div v-if="showNoiseTable" class="traffic-panel__table-wrap">
        <table class="traffic-panel__table">
          <thead>
            <tr>
              <th scope="col">Code / Cat</th>
              <th scope="col">Class</th>
              <th scope="col" class="traffic-panel__num">Est. dB(A)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in NOISE_REFERENCE_ROWS" :key="row.key">
              <td class="traffic-panel__mono">{{ row.key }}</td>
              <td>{{ row.label }}</td>
              <td class="traffic-panel__mono traffic-panel__num">{{ row.placeholderDbA }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="traffic-panel__disclaimer">{{ PLACEHOLDER_DB_DISCLAIMER }}</p>
      <p class="traffic-panel__disclaimer">{{ RELATIVE_FIELD_DISCLAIMER }}</p>
    </div>
  </section>
</template>

<style scoped>
.traffic-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border-top: 1px solid var(--color-border);
}
.traffic-panel__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-2);
}
.traffic-panel__title {
  margin: 0;
  font-size: var(--text-md);
  font-weight: var(--weight-heading);
  color: var(--color-text);
}
.traffic-panel__subtitle {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.traffic-panel__controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.traffic-panel__poll-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.traffic-panel__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.traffic-panel__loading,
.traffic-panel__feedback,
.traffic-panel__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.traffic-panel__summary {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.traffic-panel__summary strong {
  color: var(--color-text);
  font-family: var(--font-mono);
}
.traffic-panel__updated {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}
.traffic-panel__list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 220px;
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.traffic-panel__list li {
  border-bottom: 1px solid var(--color-border);
}
.traffic-panel__list li:last-child {
  border-bottom: 0;
}
.traffic-panel__row {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) auto auto auto;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 0;
  background: transparent;
  color: var(--color-text);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  text-align: left;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
}
.traffic-panel__row:hover {
  background: var(--color-surface);
}
.traffic-panel__row:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: -2px;
}
.traffic-panel__row--selected {
  background: var(--color-nav-active-bg);
}
.traffic-panel__callsign {
  font-weight: var(--weight-bold);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.traffic-panel__type {
  color: var(--color-text-muted);
}
.traffic-panel__alt {
  color: var(--color-text-muted);
  text-align: right;
}
.traffic-panel__db {
  color: var(--color-warning-text);
  font-weight: var(--weight-medium);
  text-align: right;
}
.traffic-panel__model {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-top: var(--space-2);
  border-top: 1px solid var(--color-border);
}
.traffic-panel__model-toggle {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  cursor: pointer;
}
.traffic-panel__model-toggle:hover {
  background: var(--color-surface);
}
.traffic-panel__model-toggle:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
.traffic-panel__table-wrap {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  overflow-x: auto;
}
.traffic-panel__table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-xs);
}
.traffic-panel__table th,
.traffic-panel__table td {
  padding: var(--space-1) var(--space-2);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
  color: var(--color-text);
}
.traffic-panel__table th {
  color: var(--color-text-muted);
  font-weight: var(--weight-medium);
}
.traffic-panel__table tr:last-child td {
  border-bottom: 0;
}
.traffic-panel__mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.traffic-panel__num {
  text-align: right;
}
.traffic-panel__disclaimer {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--leading-tight);
  color: var(--color-text-muted);
}
</style>
