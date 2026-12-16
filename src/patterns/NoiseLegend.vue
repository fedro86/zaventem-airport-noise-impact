<script setup lang="ts">
/**
 * PATTERN (layer 3) — the legend of the noise field, floating on the map: the colour ramp
 * (read from domain/noiseField, the same one the map paints) and the plain warning that this
 * is a relative field, not a regulatory contour. Props only.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import { computed } from 'vue'
import { NOISE_RAMP, noiseColor } from '@/domain/noiseField'

withDefaults(defineProps<{ /** Hide the explanation, keep the ramp. */ compact?: boolean }>(), {
  compact: false,
})

const ramp = computed(() => {
  const stops = NOISE_RAMP.map(([t]) => {
    const [r, g, b, a] = noiseColor(Math.max(t, 0.05))
    return `rgb(${r} ${g} ${b} / ${(a / 255).toFixed(2)}) ${t * 100}%`
  })
  return { backgroundImage: `linear-gradient(to right, ${stops.join(', ')})` }
})
</script>

<template>
  <figure class="noise-legend">
    <figcaption class="noise-legend__title">Relative aircraft noise</figcaption>
    <div class="noise-legend__ramp" :style="ramp" aria-hidden="true" />
    <div class="noise-legend__ends">
      <span>fainter</span>
      <span>louder</span>
    </div>
    <p v-if="!compact" class="noise-legend__note">
      A relative field from placeholder levels, weighed down with altitude. Not a regulatory
      contour, not a measurement.
    </p>
  </figure>
</template>

<style scoped>
.noise-legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  max-width: 17rem;
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: color-mix(in oklab, var(--color-bg) 88%, transparent);
  box-shadow: var(--shadow-md);
}
.noise-legend__title {
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}
.noise-legend__ramp {
  height: 0.6rem;
  border-radius: var(--radius-sm);
  background-color: var(--color-map-bg);
}
.noise-legend__ends {
  display: flex;
  justify-content: space-between;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.noise-legend__note {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
/* On a phone-sized map the note would cover it: the panel's footer says it too. */
@container (max-width: 480px) {
  .noise-legend__note {
    display: none;
  }
}
</style>
