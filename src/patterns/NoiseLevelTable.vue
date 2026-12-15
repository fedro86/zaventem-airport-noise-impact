<script setup lang="ts">
/**
 * PATTERN (layer 3) — the placeholder dB(A) table: ADS-B emitter categories and common ICAO
 * type codes. The levels are not measurements, and the table says so. Props only.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
export interface LevelEntry {
  code: string
  label: string
  /** null: not a noise source, left out of the field. */
  db: number | null
}

defineProps<{
  categories: LevelEntry[]
  types: LevelEntry[]
}>()
</script>

<template>
  <div class="levels">
    <p class="levels__warning">
      <UIcon name="i-lucide-triangle-alert" />
      <span
        >Placeholder levels to rank aircraft against each other. They are
        <strong>not measurements</strong> and not certified values.</span
      >
    </p>
    <div class="levels__tables">
      <table class="levels__table">
        <caption>
          ADS-B emitter category
        </caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Category</th>
            <th scope="col" class="num">dB(A)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="entry in categories" :key="entry.code">
            <td>{{ entry.code }}</td>
            <td>{{ entry.label }}</td>
            <td class="num">{{ entry.db ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
      <table class="levels__table">
        <caption>
          ICAO type code (used first)
        </caption>
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col">Example</th>
            <th scope="col" class="num">dB(A)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="entry in types" :key="entry.code">
            <td>{{ entry.code }}</td>
            <td>{{ entry.label }}</td>
            <td class="num">{{ entry.db ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.levels {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  font-size: var(--text-sm);
}
.levels__warning {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  margin: 0;
  color: var(--color-warning-text);
  line-height: var(--leading-normal);
}
.levels__warning > :first-child {
  flex: none;
  margin-top: var(--space-1);
}
.levels__tables {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: var(--space-4);
  align-items: start;
}
.levels__table {
  width: 100%;
  border-collapse: collapse;
}
.levels__table caption {
  text-align: left;
  font-weight: var(--weight-bold);
  padding-bottom: var(--space-2);
}
.levels__table th {
  text-align: left;
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);
}
.levels__table td {
  padding: var(--space-1) 0;
  border-top: 1px solid var(--color-border);
}
.levels__table .num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
