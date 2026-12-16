<script setup lang="ts">
/**
 * PATTERN (layer 3) — the map's key, floating over it: the noise ramp and what it means (and
 * does not mean), the dashed reference edges, and where the aircraft come from (live OpenSky,
 * the bundled sample, or nothing yet). Props only.
 * Board: src/design-system/cases/patterns/NoiseLegend.ts.
 */
import { computed } from 'vue'
import { TRAIL_S } from '@/domain/aircraft'

export type TrafficSource = 'live' | 'sample' | 'none'

const props = defineProps<{
  source: TrafficSource
  /** Aircraft drawn on the map. */
  count: number
}>()

const sourceText = computed(() => {
  switch (props.source) {
    case 'live':
      return `${props.count} aircraft, live from OpenSky`
    case 'sample':
      return `${props.count} aircraft from the bundled sample, not live`
    default:
      return 'No aircraft on the map yet'
  }
})
</script>

<template>
  <section class="noise-legend" aria-label="Map key">
    <p class="noise-legend__title">Relative noise field</p>
    <div class="noise-legend__ramp" aria-hidden="true" />
    <div class="noise-legend__ends" aria-hidden="true">
      <span>fainter</span>
      <span>stronger</span>
    </div>
    <p class="noise-legend__text">
      Aircraft positions and their last {{ TRAIL_S }} s of track, weighted by placeholder levels and
      altitude. Relative to this moment: not a regulatory contour, not a measurement.
    </p>
    <p class="noise-legend__edge">
      <span class="noise-legend__dash" aria-hidden="true" />
      Brussels-Capital Region and Flemish airport belt (approximate)
    </p>
    <p class="noise-legend__source" :data-source="source">{{ sourceText }}</p>
  </section>
</template>

<style scoped>
.noise-legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  max-width: 17rem;
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: color-mix(in oklab, var(--color-bg) 88%, transparent);
  box-shadow: var(--shadow-md);
  font-size: var(--text-xs);
}
.noise-legend p {
  margin: 0;
}
.noise-legend__title {
  font-family: var(--font-heading);
  font-size: var(--text-sm);
  font-weight: var(--weight-heading);
}
.noise-legend__ramp {
  height: var(--space-2);
  border-radius: var(--radius-full);
  background: linear-gradient(
    to right,
    color-mix(in oklab, var(--color-noise-faint) 30%, transparent),
    var(--color-noise-mid),
    var(--color-noise-strong)
  );
}
.noise-legend__ends {
  display: flex;
  justify-content: space-between;
  color: var(--color-text-muted);
}
.noise-legend__text {
  color: var(--color-text-muted);
}
.noise-legend__edge {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.noise-legend__dash {
  flex: none;
  width: var(--space-6);
  border-top: 2px dashed var(--color-map-edge);
}
.noise-legend__source {
  font-family: var(--font-mono);
}
.noise-legend__source[data-source='sample'] {
  color: var(--color-warning-text);
}

/* On a phone the canvas is small: keep the ramp, the source and nothing else. */
@container (max-width: 480px) {
  .noise-legend__text,
  .noise-legend__edge {
    display: none;
  }
}
</style>
