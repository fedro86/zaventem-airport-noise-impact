<script setup lang="ts">
/**
 * COMPONENT (layer 2) — pure: props only.
 * Compact legend for the relative Gaussian aircraft noise density field and dashed reference edges.
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
import { RELATIVE_FIELD_DISCLAIMER } from '@/domain/noiseTable'

export type NoiseLegendVariant = 'floating' | 'inline'

withDefaults(
  defineProps<{
    variant?: NoiseLegendVariant
    compact?: boolean
  }>(),
  {
    variant: 'floating',
    compact: false,
  },
)
</script>

<template>
  <aside
    class="noise-legend"
    :class="[`noise-legend--${variant}`, { 'noise-legend--compact': compact }]"
    aria-label="Noise field legend"
  >
    <div class="noise-legend__header">
      <span class="noise-legend__title">Relative noise field</span>
      <span class="noise-legend__unit">Gaussian KDE</span>
    </div>

    <div class="noise-legend__ramp" aria-hidden="true" />
    <div class="noise-legend__scale">
      <span>Fading</span>
      <span>Concentrated (near EBBR)</span>
    </div>

    <div v-if="!compact" class="noise-legend__edges">
      <span class="noise-legend__edge-item">
        <span class="noise-legend__swatch noise-legend__swatch--brussels" aria-hidden="true" />
        Brussels-Capital
      </span>
      <span class="noise-legend__edge-item">
        <span class="noise-legend__swatch noise-legend__swatch--belt" aria-hidden="true" />
        Flemish belt
      </span>
    </div>

    <p class="noise-legend__disclaimer">{{ RELATIVE_FIELD_DISCLAIMER }}</p>
  </aside>
</template>

<style scoped>
.noise-legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: color-mix(in oklab, var(--color-bg) 90%, transparent);
  color: var(--color-text);
  max-width: 280px;
}
.noise-legend--floating {
  box-shadow: var(--shadow-md);
  backdrop-filter: blur(8px);
}
.noise-legend--inline {
  background: var(--color-surface);
  max-width: none;
}
.noise-legend--compact {
  padding: var(--space-2) var(--space-3);
  gap: var(--space-1);
  max-width: 220px;
}
.noise-legend__header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2);
}
.noise-legend--floating .noise-legend__header {
  padding-right: var(--space-6);
}
.noise-legend__title {
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}
.noise-legend__unit {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.noise-legend__ramp {
  height: 8px;
  border-radius: var(--radius-full);
  background: linear-gradient(
    to right,
    var(--color-noise-low),
    var(--color-noise-mid),
    var(--color-noise-high),
    var(--color-noise-peak)
  );
}
.noise-legend__scale {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.noise-legend__edges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  padding-top: var(--space-1);
  border-top: 1px solid var(--color-border);
}
.noise-legend__edge-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.noise-legend__swatch {
  display: inline-block;
  width: 16px;
  height: 0;
  border-top: 2px dashed var(--color-border);
}
.noise-legend__swatch--brussels {
  border-top-color: var(--color-boundary-brussels);
}
.noise-legend__swatch--belt {
  border-top-color: var(--color-boundary-belt);
}
.noise-legend__disclaimer {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--leading-tight);
  color: var(--color-text-muted);
}

/* --bp-sm: keep the floating legend tidy on a 390px phone */
@media (max-width: 640px) {
  .noise-legend--floating {
    padding: var(--space-2) var(--space-3);
    gap: var(--space-1);
    max-width: 248px;
  }
}
</style>
