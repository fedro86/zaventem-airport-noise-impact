<script setup lang="ts">
/**
 * PATTERN (layer 3) — the aircraft in the study window, loudest contribution first (placeholder
 * level and altitude, the kernel weight), with what each level was read from. Props only.
 * Board: src/design-system/cases/patterns/AircraftList.ts.
 */
import { computed } from 'vue'
import type { Aircraft } from '@/domain/aircraft'
import { kernelWeight, noiseLevel } from '@/domain/noise'

const props = defineProps<{ aircraft: Aircraft[] }>()

const rows = computed(() =>
  props.aircraft
    .map((plane) => {
      const level = noiseLevel(plane)
      const weight =
        plane.onGround || plane.altitudeFt === null ? 0 : kernelWeight(level.db, plane.altitudeFt)
      return { plane, level, weight }
    })
    .sort((a, b) => b.weight - a.weight),
)

const altitude = (plane: Aircraft) =>
  plane.onGround
    ? 'ground'
    : plane.altitudeFt === null
      ? '—'
      : `${plane.altitudeFt.toLocaleString('en-GB')} ft`

const basis = { type: 'by type', category: 'by category', unknown: 'unknown' } as const
</script>

<template>
  <table class="aircraft-list">
    <caption class="sr-only">
      Aircraft in the study window, loudest contribution first
    </caption>
    <thead>
      <tr>
        <th scope="col">Flight</th>
        <th scope="col">Altitude</th>
        <th scope="col" class="aircraft-list__num">dB(A)*</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="{ plane, level } in rows" :key="plane.icao24">
        <th scope="row">
          <span class="aircraft-list__callsign">{{ plane.callsign ?? plane.icao24 }}</span>
          <span class="aircraft-list__muted">{{ plane.typeCode ?? level.label }}</span>
        </th>
        <td class="aircraft-list__mono">{{ altitude(plane) }}</td>
        <td class="aircraft-list__num">
          <span class="aircraft-list__mono">{{ level.db }}</span>
          <span class="aircraft-list__muted">{{ basis[level.basis] }}</span>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.aircraft-list {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
}
.aircraft-list th,
.aircraft-list td {
  padding: var(--space-1);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
  vertical-align: top;
}
.aircraft-list thead th {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
}
.aircraft-list tbody th {
  font-weight: var(--weight-regular);
}
.aircraft-list__callsign {
  display: block;
  font-family: var(--font-mono);
  font-weight: var(--weight-medium);
}
.aircraft-list__muted {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.aircraft-list__mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.aircraft-list .aircraft-list__num {
  text-align: right;
}
</style>
