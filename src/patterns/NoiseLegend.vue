<script setup lang="ts">
/**
 * PATTERN (layer 3) — what the map's colors and lines mean, and what they do not: a relative
 * density from placeholder levels, not a regulatory contour nor a measurement. Props only.
 * Board: src/design-system/cases/patterns/NoiseLegend.ts.
 */
import type { TrafficSource } from '@/domain/aircraft'

withDefaults(defineProps<{ source?: TrafficSource | null }>(), { source: null })
</script>

<template>
  <div class="noise-legend">
    <p class="noise-legend__title">Relative noise density</p>
    <div class="noise-legend__ramp" aria-hidden="true" />
    <div class="noise-legend__ends"><span>fainter</span><span>louder, lower</span></div>
    <ul class="noise-legend__keys">
      <li>
        <svg viewBox="0 0 24 8" aria-hidden="true"><line x1="0" y1="4" x2="24" y2="4" /></svg>
        Brussels-Capital Region and Flemish airport belt (approximate)
      </li>
      <li>
        <svg viewBox="-8 -8 16 16" aria-hidden="true" class="noise-legend__plane">
          <path d="M0 -7 L5 6 L0 3 L-5 6 Z" />
        </svg>
        Aircraft{{
          source === 'sample' ? ' (bundled sample)' : source === 'live' ? ' (OpenSky)' : ''
        }}
      </li>
    </ul>
    <p class="noise-legend__caveat">
      A relative field, not a regulatory noise contour. Built from placeholder dB(A) levels, not
      measurements.
    </p>
  </div>
</template>

<style scoped>
.noise-legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  max-width: calc(var(--size-panel) - var(--space-8));
  font-size: var(--text-xs);
}
.noise-legend__title {
  margin: 0;
  font-weight: var(--weight-medium);
}
.noise-legend__ramp {
  height: var(--space-2);
  border-radius: var(--radius-sm);
  background: linear-gradient(
    90deg,
    color-mix(in oklab, var(--color-noise-faint) 40%, transparent),
    var(--color-noise-mid),
    var(--color-noise-strong)
  );
}
.noise-legend__ends {
  display: flex;
  justify-content: space-between;
  color: var(--color-text-muted);
}
.noise-legend__keys {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin: var(--space-1) 0 0;
  padding: 0;
  list-style: none;
}
.noise-legend__keys li {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.noise-legend__keys svg {
  flex: none;
  width: var(--space-6);
  height: var(--space-2);
}
.noise-legend__keys line {
  stroke: var(--color-text-muted);
  stroke-width: 1.5;
  stroke-dasharray: 4 3;
}
.noise-legend__keys .noise-legend__plane {
  height: var(--space-3);
  fill: var(--color-text);
}
.noise-legend__caveat {
  margin: var(--space-1) 0 0;
  color: var(--color-text-muted);
}
</style>
