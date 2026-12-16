<script setup lang="ts">
/**
 * PATTERN (layer 3) — the placeholder levels behind the noise field: ADS-B emitter categories
 * and common ICAO types with their dB(A) figure, marked as placeholders. Types seen on the map
 * are flagged. Props only. Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import type { NoiseLevelRow } from '@/domain/noiseLevels'

withDefaults(
  defineProps<{
    categories: readonly NoiseLevelRow[]
    types: readonly NoiseLevelRow[]
    /** Keys (category numbers, type codes) of aircraft currently on the map. */
    seen?: readonly string[]
    defaultDb: number
  }>(),
  { seen: () => [] },
)
</script>

<template>
  <div class="noise-table">
    <p class="noise-table__warning">
      <UIcon name="i-lucide-info" class="noise-table__icon" aria-hidden="true" />
      Placeholder dB(A) levels to rank aircraft against each other. They are not measurements.
      Unknown aircraft count as {{ defaultDb }} dB(A).
    </p>
    <table>
      <caption>
        ADS-B emitter category
      </caption>
      <thead>
        <tr>
          <th scope="col">Category</th>
          <th scope="col" class="noise-table__db">dB(A)</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in categories" :key="row.key">
          <td>
            {{ row.label }}
            <span v-if="seen.includes(row.key)" class="noise-table__mark">on the map</span>
          </td>
          <td class="noise-table__db">{{ row.db }}</td>
        </tr>
      </tbody>
    </table>
    <details>
      <summary>ICAO type codes ({{ types.length }})</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col">Aircraft</th>
            <th scope="col" class="noise-table__db">dB(A)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in types" :key="row.key">
            <td class="noise-table__code">{{ row.key }}</td>
            <td>
              {{ row.label }}
              <span v-if="seen.includes(row.key)" class="noise-table__mark">on the map</span>
            </td>
            <td class="noise-table__db">{{ row.db }}</td>
          </tr>
        </tbody>
      </table>
    </details>
  </div>
</template>

<style scoped>
.noise-table {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  font-size: var(--text-sm);
}
.noise-table__warning {
  display: flex;
  gap: var(--space-2);
  align-items: flex-start;
  color: var(--color-text-muted);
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
th {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  text-align: left;
}
th,
td {
  padding: var(--space-1) var(--space-2) var(--space-1) 0;
  border-bottom: 1px solid var(--color-border);
}
.noise-table__icon {
  flex: none;
  width: 1.1em;
  height: 1.1em;
  margin-top: var(--space-1);
}
.noise-table__db {
  font-family: var(--font-mono);
  text-align: right;
}
.noise-table__code {
  font-family: var(--font-mono);
}
.noise-table__mark {
  margin-left: var(--space-1);
  color: var(--color-accent-text);
  font-size: var(--text-xs);
}
summary {
  cursor: pointer;
  padding: var(--space-1) 0;
}
summary:focus-visible {
  outline: 2px solid var(--color-focus-ring);
}
</style>
