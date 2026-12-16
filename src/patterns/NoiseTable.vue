<script setup lang="ts">
/**
 * PATTERN (layer 3) — the placeholder levels behind the noise field: dB(A) by ADS-B emitter
 * category and by ICAO type code, with the statement that they are not measurements. Props only.
 * Board: src/design-system/cases/patterns/NoiseTable.ts.
 */
import type { NoiseLevelRow } from '@/domain/noiseLevels'

defineProps<{
  categories: readonly NoiseLevelRow[]
  types: readonly NoiseLevelRow[]
}>()
</script>

<template>
  <div class="noise-table">
    <p class="noise-table__note">
      Placeholder levels used to weigh each aircraft. They rank quiet and loud aircraft; they are
      not measurements or certified values. The type code wins over the category; an unknown
      aircraft counts as 82 dB(A).
    </p>
    <div class="noise-table__tables">
      <table v-if="categories.length">
        <caption>
          By ADS-B emitter category
        </caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col" class="noise-table__db">dB(A)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in categories" :key="row.key">
            <td>{{ row.label }}</td>
            <td class="noise-table__db">{{ row.db }}</td>
          </tr>
        </tbody>
      </table>
      <table v-if="types.length">
        <caption>
          By ICAO type code
        </caption>
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col" class="noise-table__db">dB(A)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in types" :key="row.key">
            <td>
              <code>{{ row.key }}</code> {{ row.label }}
            </td>
            <td class="noise-table__db">{{ row.db }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.noise-table {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.noise-table__note {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.noise-table__tables {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
}
caption {
  padding-bottom: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  text-align: left;
}
th {
  padding: var(--space-1) 0;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-regular);
  text-align: left;
}
td {
  padding: var(--space-1) 0;
  border-bottom: 1px dashed var(--color-border);
}
code {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}
.noise-table__db {
  font-family: var(--font-mono);
  text-align: right;
}
</style>
