<script setup lang="ts">
/**
 * PATTERN (layer 3) — the map's legend: what the colour means, and what it does not. Floats in
 * the canvas overlay. Props only.
 * Board: src/design-system/cases/patterns/NoiseLegend.ts.
 */
import { computed } from 'vue'

export type TrafficSource = 'live' | 'sample' | 'none'

const props = defineProps<{ aircraftCount: number; source: TrafficSource }>()

const from = computed(() => {
  if (props.source === 'none') return 'Waiting for aircraft positions.'
  const n = props.aircraftCount
  const what = n === 1 ? '1 aircraft' : `${n} aircraft`
  return props.source === 'live'
    ? `From ${what} seen live by OpenSky.`
    : `From ${what} in the bundled sample, not live traffic.`
})
</script>

<template>
  <section class="noise-legend" aria-label="Noise legend">
    <h2 class="noise-legend__title">Aircraft noise, relative</h2>
    <div class="noise-legend__ramp" aria-hidden="true" />
    <div class="noise-legend__ends" aria-hidden="true">
      <span>fainter</span><span>stronger</span>
    </div>
    <p class="noise-legend__note">
      Relative field from positions, recent track and placeholder levels. Not a regulatory contour,
      not a measured dB.
    </p>
    <p class="noise-legend__from">{{ from }}</p>
  </section>
</template>

<style scoped>
.noise-legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  max-width: 17rem;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: color-mix(in oklab, var(--color-surface) 92%, transparent);
  box-shadow: var(--shadow-md);
  font-size: var(--text-xs);
}
.noise-legend__title {
  margin: 0;
  font-size: var(--text-sm);
}
.noise-legend__ramp {
  height: var(--space-2);
  border-radius: var(--radius-full);
  background: linear-gradient(
    to right,
    color-mix(in oklab, var(--color-noise-faint) 30%, transparent),
    var(--color-noise-faint),
    var(--color-noise-mid),
    var(--color-noise-strong)
  );
}
.noise-legend__ends {
  display: flex;
  justify-content: space-between;
  color: var(--color-text-muted);
}
.noise-legend__note,
.noise-legend__from {
  margin: 0;
  color: var(--color-text-muted);
}
.noise-legend__from {
  color: var(--color-text);
}
</style>
