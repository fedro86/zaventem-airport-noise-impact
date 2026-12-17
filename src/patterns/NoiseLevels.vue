<script setup lang="ts">
/**
 * PATTERN (layer 3) — the placeholder level table: ICAO type codes and ADS-B emitter categories
 * to dB(A), and the fallback. Says they are not measurements. Reads the domain's tables; no
 * props. Board: src/design-system/cases/patterns/NoiseLevels.ts.
 */
import { CATEGORY_LEVELS, TYPE_LEVELS, UNKNOWN_DB } from '@/domain/noise'

const types = Object.entries(TYPE_LEVELS).sort(([, a], [, b]) => b.db - a.db)
const categories = Object.entries(CATEGORY_LEVELS).sort(([, a], [, b]) => b.db - a.db)
</script>

<template>
  <div class="noise-levels">
    <p class="noise-levels__note">
      Placeholder levels in dB(A), used only to weigh aircraft against each other. They are not
      measurements. A type code wins over the emitter category; with neither,
      {{ UNKNOWN_DB }} dB(A).
    </p>
    <div class="noise-levels__tables">
      <table>
        <caption>
          ICAO type code
        </caption>
        <tbody>
          <tr v-for="[code, level] in types" :key="code">
            <th scope="row">
              <span class="noise-levels__code">{{ code }}</span>
              <span class="noise-levels__muted">{{ level.label }}</span>
            </th>
            <td>{{ level.db }}</td>
          </tr>
        </tbody>
      </table>
      <table>
        <caption>
          ADS-B emitter category
        </caption>
        <tbody>
          <tr v-for="[code, level] in categories" :key="code">
            <th scope="row">
              <span class="noise-levels__code">{{ code }}</span>
              <span class="noise-levels__muted">{{ level.label }}</span>
            </th>
            <td>{{ level.db }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.noise-levels {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  font-size: var(--text-sm);
}
.noise-levels__note {
  margin: 0;
  color: var(--color-text-muted);
}
.noise-levels__tables {
  display: grid;
  gap: var(--space-4);
}
.noise-levels table {
  width: 100%;
  border-collapse: collapse;
}
.noise-levels caption {
  padding-bottom: var(--space-1);
  font-weight: var(--weight-medium);
  text-align: left;
}
.noise-levels th,
.noise-levels td {
  padding: var(--space-1);
  border-bottom: 1px solid var(--color-border);
  vertical-align: top;
}
.noise-levels th {
  font-weight: var(--weight-regular);
  text-align: left;
}
.noise-levels td {
  font-family: var(--font-mono);
  text-align: right;
}
.noise-levels__code {
  display: inline-block;
  min-width: 3.5em;
  font-family: var(--font-mono);
}
.noise-levels__muted {
  color: var(--color-text-muted);
}
</style>
