<script setup lang="ts">
/**
 * PATTERN (layer 3) — the placeholder levels table: ADS-B emitter categories and common ICAO
 * type codes with the dB(A) figure each one weighs with in the field. Says plainly that these
 * are placeholders, not measurements. Board: src/design-system/cases/patterns/NoiseLevels.ts.
 */
import type { NoiseRow } from '@/domain/noiseLevel'

defineProps<{ categories: readonly NoiseRow[]; types: readonly NoiseRow[]; unknownDb: number }>()
</script>

<template>
  <div class="noise-levels">
    <p class="noise-levels__note">
      Placeholder dB(A) levels, not measurements: they only rank aircraft against each other in the
      relative field. Anything unknown counts as {{ unknownDb }} dB(A).
    </p>
    <table
      v-for="table in [
        { title: 'ICAO type code', rows: types },
        { title: 'ADS-B emitter category', rows: categories },
      ]"
      :key="table.title"
      class="noise-levels__table"
    >
      <caption>
        {{
          table.title
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col">Code</th>
          <th scope="col">Aircraft</th>
          <th scope="col" class="noise-levels__num">dB(A)</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in table.rows" :key="row.code">
          <td class="noise-levels__code">{{ row.code }}</td>
          <td>{{ row.label }}</td>
          <td class="noise-levels__num">{{ row.db }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.noise-levels {
  display: grid;
  gap: var(--space-3);
}
.noise-levels__note {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.noise-levels__table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-xs);
}
.noise-levels__table caption {
  padding-bottom: var(--space-1);
  color: var(--color-text);
  font-weight: var(--weight-heading);
  text-align: left;
}
.noise-levels__table th {
  color: var(--color-text-muted);
  font-weight: var(--weight-regular);
  text-align: left;
}
.noise-levels__table th,
.noise-levels__table td {
  padding: var(--space-1) var(--space-2) var(--space-1) 0;
  border-bottom: 1px solid var(--color-border);
}
.noise-levels__code {
  font-family: var(--font-mono);
}
.noise-levels__table .noise-levels__num {
  padding-right: 0;
  font-family: var(--font-mono);
  text-align: right;
}
</style>
