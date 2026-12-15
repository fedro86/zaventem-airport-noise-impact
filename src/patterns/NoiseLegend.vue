<script setup lang="ts">
/**
 * PATTERN (layer 3) — the legend of the noise field and what it is not: a relative field, from
 * placeholder levels, not a regulatory contour. Props only.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
</script>

<template>
  <section class="legend" aria-label="Noise field legend">
    <div class="legend__bar" aria-hidden="true" />
    <div class="legend__ends">
      <span>Fainter</span>
      <span>Relative noise</span>
      <span>Louder</span>
    </div>
    <p v-if="!compact" class="legend__note">
      <strong>Relative field, not a regulatory contour.</strong> Each aircraft adds a Gaussian
      kernel at its position and along a short stretch of its track, heavier for louder types and
      lower altitudes. Levels are placeholders, not measurements.
    </p>
  </section>
</template>

<style scoped>
.legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.legend__bar {
  height: var(--space-2);
  border-radius: var(--radius-full);
  background: linear-gradient(
    to right,
    transparent,
    var(--color-noise-faint),
    var(--color-noise-low),
    var(--color-noise-mid),
    var(--color-noise-high),
    var(--color-noise-peak)
  );
}
.legend__ends {
  display: flex;
  justify-content: space-between;
}
.legend__note {
  margin: var(--space-1) 0 0;
  line-height: var(--leading-normal);
  color: var(--color-text);
}
</style>
