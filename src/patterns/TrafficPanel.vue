<script setup lang="ts">
/**
 * PATTERN (layer 3) — where the aircraft come from (live OpenSky or the bundled sample), why,
 * when, the opt-in 30 s polling switch, and the aircraft weighing most in the noise field.
 * Props + emit only. Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import PanelFrame, { type PanelStatus } from '@/components/PanelFrame.vue'
import type { TrafficSource } from '@/domain/aircraft'

export interface TrafficRow {
  id: string
  callsign: string
  /** "1,240 m", "on ground". */
  altitude: string
  db: number
  /** What the level comes from ("A320", "Heavy (> 136 t)", "Unknown type"). */
  basis: string
}

const props = withDefaults(
  defineProps<{
    status: PanelStatus
    source: TrafficSource | null
    /** Why the sample is shown, or any other notice about the feed. */
    notice?: string | null
    count?: number
    /** Unix seconds of the positions. */
    updatedAt?: number | null
    rows?: TrafficRow[]
    errorMessage?: string
    refreshing?: boolean
    /** Polling is opt-in. */
    polling?: boolean
    /** True when the sample is forced (?sample=1): no live polling. */
    pollingDisabled?: boolean
  }>(),
  {
    notice: null,
    count: 0,
    updatedAt: null,
    rows: () => [],
    errorMessage: undefined,
    refreshing: false,
    polling: false,
    pollingDisabled: false,
  },
)

const emit = defineEmits<{ refresh: []; 'update:polling': [value: boolean] }>()

function clock(seconds: number | null): string {
  if (seconds === null) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Brussels',
  }).format(new Date(seconds * 1000))
}

const sourceLabel = () => (props.source === 'live' ? 'Live · OpenSky' : 'Sample data')
</script>

<template>
  <PanelFrame
    title="Aircraft"
    icon="i-lucide-plane"
    :status="status"
    :error-message="errorMessage"
    empty-message="No aircraft in the study window right now."
    retry-label="Retry"
    @retry="emit('refresh')"
  >
    <template #actions>
      <UBadge
        v-if="source"
        :color="source === 'live' ? 'success' : 'warning'"
        variant="soft"
        :icon="source === 'live' ? 'i-lucide-radio' : 'i-lucide-package'"
      >
        {{ sourceLabel() }}
      </UBadge>
    </template>

    <div class="traffic__summary">
      <span class="traffic__count">{{ count }}</span>
      <span>aircraft in the window · positions at {{ clock(updatedAt) }}</span>
    </div>

    <table v-if="rows.length" class="traffic__table">
      <caption class="sr-only">
        Aircraft weighing most in the noise field
      </caption>
      <thead>
        <tr>
          <th scope="col">Flight</th>
          <th scope="col">Altitude</th>
          <th scope="col" class="num">dB(A)*</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <td>
            <strong>{{ row.callsign }}</strong>
            <small>{{ row.basis }}</small>
          </td>
          <td>{{ row.altitude }}</td>
          <td class="num">{{ row.db }}</td>
        </tr>
      </tbody>
    </table>

    <template #footer>
      <UAlert
        v-if="notice"
        class="traffic__notice"
        color="warning"
        variant="subtle"
        icon="i-lucide-info"
        :description="notice"
      />
      <div class="traffic__controls">
        <USwitch
          :model-value="polling"
          :disabled="pollingDisabled"
          label="Poll OpenSky every 30 s"
          @update:model-value="(value: boolean) => emit('update:polling', value)"
        />
        <UButton
          size="xs"
          color="neutral"
          variant="outline"
          icon="i-lucide-refresh-cw"
          :loading="refreshing"
          :disabled="pollingDisabled"
          @click="emit('refresh')"
        >
          Fetch now
        </UButton>
      </div>
      <p class="traffic__fine">* Placeholder levels, not measurements.</p>
    </template>
  </PanelFrame>
</template>

<style scoped>
.traffic__summary {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.traffic__count {
  font-family: var(--font-heading);
  font-size: var(--text-2xl);
  font-weight: var(--weight-bold);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
.traffic__table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
}
.traffic__table th {
  text-align: left;
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  padding-bottom: var(--space-1);
}
.traffic__table td {
  padding: var(--space-1) 0;
  border-top: 1px solid var(--color-border);
  vertical-align: top;
}
.traffic__table td small {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.traffic__table .num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.traffic__notice {
  margin-bottom: var(--space-3);
}
.traffic__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  color: var(--color-text);
}
.traffic__fine {
  margin: var(--space-2) 0 0;
}
</style>
