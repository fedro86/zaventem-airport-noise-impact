<script setup lang="ts">
/**
 * PATTERN (layer 3) — the noise map's key, floated over the map: the colour ramp from faint to
 * strong, the dashed reference edges, the aircraft arrow, and the plain statement that the
 * field is relative, not a regulatory contour. Props only.
 * Board: src/design-system/cases/patterns/NoiseLegend.ts.
 */
withDefaults(
  defineProps<{
    /** How many aircraft feed the field now. */
    aircraftCount: number
    /** Where they come from: live OpenSky positions or the bundled sample. */
    source: 'live' | 'sample'
  }>(),
  {},
)
</script>

<template>
  <section class="noise-legend" aria-label="Map key">
    <p class="noise-legend__title">Relative noise field</p>
    <div class="noise-legend__ramp" aria-hidden="true" />
    <div class="noise-legend__ends">
      <span>fainter</span>
      <span>stronger</span>
    </div>
    <ul class="noise-legend__keys">
      <li>
        <svg viewBox="0 0 24 8" class="noise-legend__edge" aria-hidden="true">
          <line x1="0" y1="4" x2="24" y2="4" />
        </svg>
        Brussels region and airport belt (approximate)
      </li>
      <li>
        <svg viewBox="0 0 16 16" class="noise-legend__plane" aria-hidden="true">
          <path d="M8 2 L12 13 L8 10.5 L4 13 Z" />
        </svg>
        {{ aircraftCount }} aircraft,
        {{ source === 'live' ? 'live from OpenSky' : 'bundled sample' }}
      </li>
    </ul>
    <p class="noise-legend__note">
      Traffic density weighted by placeholder levels and altitude. Not a regulatory noise contour.
    </p>
  </section>
</template>

<style scoped>
.noise-legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  width: min(17rem, calc(100% - 2 * var(--space-3)));
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: color-mix(in oklab, var(--color-bg) 88%, transparent);
  box-shadow: var(--shadow-md);
  font-size: var(--text-xs);
}
.noise-legend__title {
  margin: 0;
  font-weight: var(--weight-heading);
}
.noise-legend__ramp {
  height: var(--space-2);
  border-radius: var(--radius-sm);
  background: linear-gradient(
    90deg,
    color-mix(in oklab, var(--color-noise-faint) 40%, transparent),
    var(--color-noise-faint) 30%,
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
.noise-legend__edge {
  width: 1.5rem;
  flex: none;
  stroke: var(--color-map-edge);
  stroke-width: 1.5;
  stroke-dasharray: 3 4;
}
.noise-legend__plane {
  width: 1rem;
  flex: none;
  fill: var(--color-text);
}
.noise-legend__note {
  margin: 0;
  color: var(--color-text-muted);
}
/* On a phone the map is short: the key keeps the ramp and the warning, not the symbols. */
@container (max-width: 768px) {
  .noise-legend {
    width: min(14rem, calc(100% - 2 * var(--space-3)));
    padding: var(--space-2);
  }
  .noise-legend__keys {
    display: none;
  }
}
</style>
