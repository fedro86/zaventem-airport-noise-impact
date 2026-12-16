<script setup lang="ts">
/**
 * PATTERN (layer 3) — the placeholder levels behind the noise field: by ICAO type code (which
 * wins when known) and by ADS-B emitter category, and the level for anything unknown. Says
 * plainly that they are placeholders, not measurements. Props only.
 * Board: src/design-system/cases/patterns/NoiseTable.ts.
 */
import type { TableColumn } from '@nuxt/ui'
import type { NoiseRow } from '@/domain/noiseLevels'

defineProps<{
  types: readonly NoiseRow[]
  categories: readonly NoiseRow[]
  unknownDb: number
}>()

const typeColumns: TableColumn<NoiseRow>[] = [
  { accessorKey: 'key', header: 'Type' },
  { accessorKey: 'label', header: 'Aircraft' },
  { accessorKey: 'db', header: 'dB(A)' },
]
const categoryColumns: TableColumn<NoiseRow>[] = [
  { accessorKey: 'key', header: 'Cat.' },
  { accessorKey: 'label', header: 'ADS-B emitter category' },
  { accessorKey: 'db', header: 'dB(A)' },
]
</script>

<template>
  <div class="noise-table">
    <p class="noise-table__warning">
      Placeholder levels to rank aircraft, not measurements: real levels depend on the engine, the
      weight, the procedure and where you stand. Anything unknown counts as
      {{ unknownDb }} dB(A).
    </p>
    <UTable :data="[...types]" :columns="typeColumns" class="noise-table__table" />
    <UTable :data="[...categories]" :columns="categoryColumns" class="noise-table__table" />
  </div>
</template>

<style scoped>
.noise-table {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.noise-table__warning {
  margin: 0;
  color: var(--color-warning-text);
  font-size: var(--text-sm);
}
.noise-table__table {
  font-family: var(--font-mono);
}
</style>
