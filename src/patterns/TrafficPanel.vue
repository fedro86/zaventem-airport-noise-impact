<script setup lang="ts">
/**
 * PATTERN (layer 3) — where the aircraft on the map come from (live OpenSky or the bundled
 * sample, and why), the opt-in polling switch, and the aircraft weighing most in the field.
 * Props + emit only: `update:polling` (v-model), `reload` (ask OpenSky again).
 * Board: src/design-system/cases/patterns/TrafficPanel.ts.
 */
import { computed } from 'vue'
import { AIRPORT_TIME_ZONE, POLL_INTERVAL_S } from '@/domain/airport'

export interface TrafficRow {
  id: string
  callsign: string
  /** Type code, or the category's words. */
  kind: string
  altitudeFt: number | null
  onGround: boolean
  db: number
}

const props = withDefaults(
  defineProps<{
    source: 'live' | 'sample'
    /** Why the sample shows: asked for (`?sample=1`) or OpenSky unreachable. */
    sampleReason?: 'forced' | 'unreachable' | null
    /** What went wrong with OpenSky, in words. */
    problem?: string
    /** Unix seconds of the snapshot. */
    snapshotTime: number | null
    count: number
    loudest: TrafficRow[]
    polling: boolean
    /** A link that reloads the page with live positions (shown when the sample was forced). */
    liveHref?: string
  }>(),
  { sampleReason: null, problem: undefined, liveHref: undefined },
)

const emit = defineEmits<{ 'update:polling': [value: boolean]; reload: [] }>()

const clock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: AIRPORT_TIME_ZONE,
})
const snapshot = computed(() =>
  props.snapshotTime === null ? null : clock.format(new Date(props.snapshotTime * 1000)),
)
const pollLabel = `Ask OpenSky every ${POLL_INTERVAL_S} s`
const altitude = (row: TrafficRow) =>
  row.onGround
    ? 'on ground'
    : row.altitudeFt === null
      ? 'alt. unknown'
      : `${(Math.round(row.altitudeFt / 100) * 100).toLocaleString('en-GB')} ft`
</script>

<template>
  <section class="traffic" aria-label="Aircraft">
    <UAlert
      v-if="source === 'sample' && sampleReason === 'unreachable'"
      color="warning"
      variant="subtle"
      icon="i-lucide-radio-tower"
      title="OpenSky could not be reached"
      :description="`${problem ? `${problem} ` : ''}The map shows a bundled sample of aircraft instead, not live traffic.`"
      :actions="[
        {
          label: 'Ask OpenSky again',
          color: 'neutral',
          variant: 'outline',
          icon: 'i-lucide-rotate-cw',
          onClick: () => emit('reload'),
        },
      ]"
    />
    <UAlert
      v-else-if="source === 'sample'"
      color="neutral"
      variant="subtle"
      icon="i-lucide-flask-conical"
      title="Bundled sample"
      description="The page was opened with ?sample=1: these aircraft are a made-up snapshot, not live traffic."
      :actions="
        liveHref
          ? [{ label: 'Use live positions', color: 'neutral', variant: 'outline', href: liveHref }]
          : undefined
      "
    />

    <div class="traffic__source">
      <p class="traffic__count">
        <strong>{{ count }}</strong> aircraft in the study window
      </p>
      <p class="traffic__time">
        {{ source === 'live' ? 'Live from OpenSky' : 'Sample snapshot'
        }}{{ snapshot ? `, ${snapshot} Brussels time` : '' }}
      </p>
    </div>

    <div v-if="source === 'live' || sampleReason === 'unreachable'" class="traffic__poll">
      <USwitch
        :model-value="polling"
        :label="pollLabel"
        description="Off by default: OpenSky limits anonymous requests."
        @update:model-value="(value: boolean) => emit('update:polling', value)"
      />
    </div>

    <p v-if="count === 0" class="traffic__none">
      No aircraft in the study window right now, so the map shows no field.
      {{ source === 'live' ? 'Turn polling on to keep watching.' : '' }}
    </p>

    <div v-if="loudest.length" class="traffic__loudest">
      <h3 class="traffic__heading">Weighing most in the field</h3>
      <ol class="traffic__list">
        <li v-for="row in loudest" :key="row.id" class="traffic__row">
          <span class="traffic__callsign">{{ row.callsign || row.id }}</span>
          <span class="traffic__kind">{{ row.kind }}</span>
          <span class="traffic__alt">{{ altitude(row) }}</span>
          <span class="traffic__db">{{ row.db }} dB(A)*</span>
        </li>
      </ol>
      <p class="traffic__foot">* placeholder level, not a measurement.</p>
    </div>
  </section>
</template>

<style scoped>
.traffic {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  font-size: var(--text-sm);
}
.traffic p {
  margin: 0;
}
.traffic__count strong {
  font-family: var(--font-mono);
  font-size: var(--text-lg);
}
.traffic__time,
.traffic__foot {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.traffic__heading {
  margin: 0 0 var(--space-1);
  font-size: var(--text-sm);
}
.traffic__list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.traffic__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto auto;
  gap: var(--space-2);
  padding: var(--space-1) 0;
  border-bottom: 1px solid var(--color-border);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}
.traffic__callsign {
  font-weight: var(--weight-bold);
}
.traffic__kind,
.traffic__alt {
  overflow: hidden;
  color: var(--color-text-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.traffic__db {
  text-align: right;
}
</style>
