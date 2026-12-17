<script setup lang="ts">
/**
 * PATTERN (layer 3) — the map's legend: the noise ramp from faint to strong, the dashed
 * reference edges, and what the field is not (a regulatory contour, a measurement).
 * Board: src/design-system/cases/patterns/NoiseLegend.ts.
 */
defineProps<{ aircraftCount: number }>()
</script>

<template>
  <div class="noise-legend">
    <div class="noise-legend__ramp-row">
      <span class="noise-legend__muted">fainter</span>
      <span class="noise-legend__ramp" aria-hidden="true" />
      <span class="noise-legend__muted">stronger</span>
    </div>
    <p class="noise-legend__text">
      Relative noise field from {{ aircraftCount }} aircraft: a kernel density weighted by
      placeholder dB(A) and altitude. Not a regulatory contour, not a measurement.
    </p>
    <p class="noise-legend__text noise-legend__edges">
      <svg width="28" height="6" aria-hidden="true"><line x1="0" y1="3" x2="28" y2="3" /></svg>
      Brussels-Capital Region and Flemish airport belt (approximate)
    </p>
  </div>
</template>

<style scoped>
.noise-legend {
  display: grid;
  gap: var(--space-2);
  max-width: 300px;
  font-size: var(--text-xs);
}
.noise-legend__ramp-row {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.noise-legend__ramp {
  flex: 1;
  height: var(--space-2);
  border-radius: var(--radius-full);
  background: linear-gradient(
    to right,
    transparent,
    var(--color-noise-faint) 35%,
    var(--color-noise-strong)
  );
}
.noise-legend__muted {
  color: var(--color-text-muted);
}
.noise-legend__text {
  margin: 0;
}
.noise-legend__edges {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  color: var(--color-text-muted);
}
.noise-legend__edges line {
  stroke: var(--color-reference-edge);
  stroke-width: 1.5;
  stroke-dasharray: 4 4;
}
</style>
