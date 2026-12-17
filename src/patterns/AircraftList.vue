<script setup lang="ts">
/**
 * PATTERN (layer 3) — the aircraft in the study window, as flight strips: callsign, type,
 * altitude and placeholder level, loudest contribution first. Says where they come from
 * (OpenSky live, or the bundled sample and why) and holds the opt-in polling switch.
 * Props in; `update:polling` and `live` (try OpenSky again) out.
 * Board: src/design-system/cases/patterns/AircraftList.ts.
 */
import { computed, ref } from 'vue'
import { POLL_INTERVAL_S } from '@/domain/airport'
import type { LevelSource } from '@/domain/noiseLevel'

export interface AircraftRow {
  id: string
  callsign: string | null
  typeCode: string | null
  altitudeM: number
  onGround: boolean
  db: number
  levelSource: LevelSource
}

export type AircraftSource = 'live' | 'sample'

const props = withDefaults(
  defineProps<{
    rows: readonly AircraftRow[]
    source: AircraftSource
    /** Why the sample shows: asked for (`?sample=1`), or OpenSky failed (its words). */
    sampleReason?: string | null
    polling?: boolean
    /** Polling makes sense only when live data may come (not with `?sample=1`). */
    canPoll?: boolean
    /** How many strips before "Show all". */
    visible?: number
  }>(),
  { sampleReason: null, polling: false, canPoll: true, visible: 5 },
)

const emit = defineEmits<{ 'update:polling': [value: boolean]; live: [] }>()

const expanded = ref(false)
const shown = computed(() => (expanded.value ? props.rows : props.rows.slice(0, props.visible)))
const LEVEL_SOURCE: Record<LevelSource, string> = {
  type: 'by type',
  category: 'by category',
  unknown: 'unknown',
}
const altitude = (row: AircraftRow) =>
  row.onGround ? 'on ground' : `${Math.round(row.altitudeM / 10) * 10} m`
</script>

<template>
  <div class="aircraft-list">
    <div class="aircraft-list__source">
      <UBadge
        :color="source === 'live' ? 'success' : 'warning'"
        variant="subtle"
        :icon="source === 'live' ? 'i-lucide-radio' : 'i-lucide-package'"
        :label="source === 'live' ? 'Live, OpenSky' : 'Bundled sample'"
      />
      <span class="aircraft-list__muted">{{ rows.length }} aircraft</span>
    </div>
    <p v-if="source === 'sample' && sampleReason" class="aircraft-list__notice" role="status">
      {{ sampleReason }}
      <UButton
        v-if="canPoll"
        size="xs"
        color="neutral"
        variant="link"
        label="Try OpenSky again"
        @click="emit('live')"
      />
    </p>
    <USwitch
      v-if="canPoll"
      :model-value="polling"
      size="sm"
      :label="`Follow live traffic, every ${POLL_INTERVAL_S} s`"
      @update:model-value="emit('update:polling', $event)"
    />
    <ol v-if="rows.length" class="aircraft-list__strips" aria-label="Aircraft, loudest first">
      <li v-for="row in shown" :key="row.id" class="aircraft-list__strip">
        <span class="aircraft-list__callsign">{{ row.callsign ?? row.id }}</span>
        <span class="aircraft-list__type">{{ row.typeCode ?? '—' }}</span>
        <span class="aircraft-list__alt">{{ altitude(row) }}</span>
        <span
          class="aircraft-list__db"
          :title="`Placeholder level, ${LEVEL_SOURCE[row.levelSource]}`"
        >
          {{ row.db }} dB(A)*
        </span>
      </li>
    </ol>
    <UButton
      v-if="rows.length > visible"
      size="xs"
      color="neutral"
      variant="ghost"
      :icon="expanded ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
      :label="expanded ? 'Show fewer' : `Show all ${rows.length}`"
      @click="expanded = !expanded"
    />
    <p class="aircraft-list__muted aircraft-list__foot">
      * Placeholder levels, not measurements. OpenSky gives no aircraft type: live aircraft are
      levelled by their ADS-B category.
    </p>
  </div>
</template>

<style scoped>
.aircraft-list {
  display: grid;
  gap: var(--space-2);
  justify-items: start;
}
.aircraft-list > * {
  max-width: 100%;
}
.aircraft-list__source {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.aircraft-list__notice {
  margin: 0;
  color: var(--color-warning-text);
  font-size: var(--text-sm);
}
.aircraft-list__strips {
  display: grid;
  gap: var(--space-1);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}
.aircraft-list__strip {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.8fr) minmax(0, 1fr) auto;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}
.aircraft-list__callsign {
  font-weight: var(--weight-heading);
}
.aircraft-list__type,
.aircraft-list__alt {
  color: var(--color-text-muted);
}
.aircraft-list__muted {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.aircraft-list__foot {
  margin: 0;
  font-size: var(--text-xs);
}
</style>
