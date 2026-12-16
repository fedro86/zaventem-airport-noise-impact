<script setup lang="ts">
/**
 * PATTERN (layer 3) — the placeholder levels behind the field: ADS-B emitter categories and
 * common ICAO type codes, each with a placeholder dB(A). Says plainly they are not
 * measurements. Reads the tables from domain/ (they are facts of the product, not data).
 * Board: src/design-system/cases/patterns/NoiseTable.ts.
 */
import { CATEGORY_LEVELS, TYPE_LEVELS, UNKNOWN_DB } from '@/domain/noise'

withDefaults(defineProps<{ open?: boolean }>(), { open: false })
</script>

<template>
  <details class="noise-table" :open="open">
    <summary class="noise-table__summary">Placeholder noise levels</summary>
    <p class="noise-table__note">
      Rough guesses that rank aircraft by how loud they tend to be. They are not measurements and
      not certified levels. A type code wins over the category; an aircraft with neither counts as
      {{ UNKNOWN_DB }} dB(A).
    </p>
    <div class="noise-table__tables">
      <table>
        <caption>
          By ADS-B emitter category
        </caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col" class="noise-table__num">dB(A)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in CATEGORY_LEVELS" :key="row.category">
            <td>{{ row.label }}</td>
            <td class="noise-table__num">{{ row.db }}</td>
          </tr>
        </tbody>
      </table>
      <table>
        <caption>
          By ICAO type code
        </caption>
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col" class="noise-table__num">dB(A)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in TYPE_LEVELS" :key="row.typeCode">
            <td>
              <abbr :title="row.label">{{ row.typeCode }}</abbr>
              <span class="noise-table__name">{{ row.label }}</span>
            </td>
            <td class="noise-table__num">{{ row.db }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </details>
</template>

<style scoped>
.noise-table {
  font-size: var(--text-sm);
}
.noise-table__summary {
  cursor: pointer;
  font-family: var(--font-heading);
  font-weight: var(--weight-heading);
}
.noise-table__summary:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
.noise-table__note {
  margin: var(--space-2) 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.noise-table__tables {
  display: grid;
  gap: var(--space-3);
}
table {
  width: 100%;
  border-collapse: collapse;
}
caption {
  padding-bottom: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  text-align: left;
}
th,
td {
  padding: var(--space-1) 0;
  border-bottom: 1px solid var(--color-border);
  text-align: left;
}
th {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
}
abbr {
  font-family: var(--font-mono);
  text-decoration: none;
}
.noise-table__name {
  margin-left: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.noise-table__num {
  font-family: var(--font-mono);
  text-align: right;
}
</style>
